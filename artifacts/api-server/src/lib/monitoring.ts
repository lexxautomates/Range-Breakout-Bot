import { logger } from "./logger.js";
import { alpaca } from "./alpaca.ts";

// Trade monitoring interface
export interface TradeMetrics {
  totalTrades: number;
  avgPnl: number;
  activeBots: number;
  latencyStats: {
    api: number;
    execution: number;
    total: number;
  };
  errorRate: number;
  lastUpdated: Date;
}

// Monitoring middleware
export const monitoringMiddleware = (req, res, next) => {
  const start = Date.now();
  const reqId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Log request start
  logger.info({
    method: req.method,
    path: req.url,
    reqId,
    event: "request_start",
    timestamp: new Date().toISOString()
  });

  // Track response
  res.on("finish", () => {
    const duration = Date.now() - start;
    const status = res.statusCode;

    logger.info({
      method: req.method,
      path: req.url,
      duration,
      status,
      reqId,
      event: "request_complete",
      timestamp: new Date().toISOString()
    });

    // Monitor for slow responses (>2s)
    if (duration > 2000) {
      logger.warn({
        duration,
        method: req.method,
        path: req.url,
        reqId,
        event: "slow_response"
      });
    }
  });

  next();
};

// Trade monitoring service
export class TradeMonitor {
  private metrics: TradeMetrics;
  private startTime: Date;

  constructor() {
    this.metrics = {
      totalTrades: 0,
      avgPnl: 0,
      activeBots: 0,
      latencyStats: {
        api: 0,
        execution: 0,
        total: 0
      },
      errorRate: 0,
      lastUpdated: new Date()
    };
    this.startTime = new Date();
  }

  // Update metrics with new trade data
  updateTrade(trade) {
    this.metrics.totalTrades++;

    // Calculate running average P&L
    const newAvg = (this.metrics.avgPnl * (this.metrics.totalTrades - 1) + trade.pnl) / this.metrics.totalTrades;
    this.metrics.avgPnl = newAvg;

    // Update timestamp
    this.metrics.lastUpdated = new Date();

    logger.info({
      tradeId: trade.id,
      symbol: trade.symbol,
      pnl: trade.pnl,
      totalTrades: this.metrics.totalTrades,
      avgPnl: this.metrics.avgPnl,
      event: "trade_completed"
    });
  }

  // Get current metrics
  getMetrics(): TradeMetrics {
    return { ...this.metrics };
  }

  // Set active bot count
  setActiveBots(count: number) {
    this.metrics.activeBots = count;
  }

  // Update error rate
  updateErrorRate(errors: number, total: number) {
    this.metrics.errorRate = total > 0 ? (errors / total) * 100 : 0;
  }

  // Get uptime
  getUptime(): number {
    return Date.now() - this.startTime.getTime();
  }
}

// Alert conditions
export const AlertConditions = {
  HIGH_ERROR_RATE: 10, // 10% error rate
  SLOW_API_RESPONSE: 5000, // 5 seconds
  CRITICAL_PNL_LOSS: -1000, // $1000 loss
  MAX_BOT_COUNT: 50 // Maximum concurrent bots
};

// Alert handler
export function checkAlerts(metrics: TradeMetrics): string[] {
  const alerts: string[] = [];

  if (metrics.errorRate > AlertConditions.HIGH_ERROR_RATE) {
    alerts.push(`High error rate detected: ${metrics.errorRate.toFixed(2)}%`);
  }

  if (metrics.avgPnl < AlertConditions.CRITICAL_PNL_LOSS) {
    alerts.push(`Critical P&L loss: $${metrics.avgPnl.toFixed(2)}`);
  }

  if (metrics.activeBots > AlertConditions.MAX_BOT_COUNT) {
    alerts.push(`Bot count exceeded: ${metrics.activeBots} bots active`);
  }

  return alerts;
}

// Initialize monitoring service
export const tradeMonitor = new TradeMonitor();

// Export monitoring endpoints
export const monitoringRoutes = {
  "/api/monitoring/trades": {
    get: async (req, res) => {
      try {
        const metrics = tradeMonitor.getMetrics();
        const alerts = checkAlerts(metrics);

        res.json({
          success: true,
          data: {
            ...metrics,
            uptime: tradeMonitor.getUptime(),
            alerts,
            timestamp: new Date().toISOString()
          }
        });
      } catch (error) {
        logger.error(`Monitoring error: ${error.message}`);
        res.status(500).json({
          success: false,
          error: "Monitoring service unavailable"
        });
      }
    }
  },

  "/api/monitoring/health": {
    get: async (req, res) => {
      try {
        const account = await alpaca.getAccount();
        const metrics = tradeMonitor.getMetrics();

        res.json({
          success: true,
          data: {
            api: {
              status: "connected",
              account: account.status,
              buyingPower: account.buying_power
            },
            system: {
              uptime: tradeMonitor.getUptime(),
              activeBots: metrics.activeBots,
              totalTrades: metrics.totalTrades
            },
            timestamp: new Date().toISOString()
          }
        });
      } catch (error) {
        logger.error(`Health check failed: ${error.message}`);
        res.status(500).json({
          success: false,
          error: "Health check failed"
        });
      }
    }
  }
};