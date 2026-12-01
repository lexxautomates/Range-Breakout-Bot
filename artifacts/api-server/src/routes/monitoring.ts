import { Router } from "express";
import { monitoringMiddleware, monitoringRoutes, tradeMonitor } from "../lib/monitoring";

const router = Router();

// Apply monitoring middleware to all routes
router.use(monitoringMiddleware);

// Register monitoring endpoints
Object.entries(monitoringRoutes).forEach(([path, handler]) => {
  const method = Object.keys(handler)[0];
  const handlerFunction = handler[method];

  if (method === "get") {
    router.get(path.split("/").pop(), handlerFunction);
  } else if (method === "post") {
    router.post(path.split("/").pop(), handlerFunction);
  }
});

// Additional monitoring endpoints
router.get("/metrics", (req, res) => {
  try {
    const metrics = tradeMonitor.getMetrics();
    res.json({
      success: true,
      data: {
        ...metrics,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch metrics"
    });
  }
});

router.get("/alerts", (req, res) => {
  try {
    const metrics = tradeMonitor.getMetrics();
    const alerts = require("../lib/monitoring").checkAlerts(metrics);

    res.json({
      success: true,
      data: {
        alerts,
        count: alerts.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch alerts"
    });
  }
});

router.post("/metrics/active-bots", (req, res) => {
  try {
    const { count } = req.body;
    if (typeof count === "number") {
      tradeMonitor.setActiveBots(count);
      res.json({
        success: true,
        message: `Active bots updated to ${count}`
      });
    } else {
      res.status(400).json({
        success: false,
        error: "Invalid bot count"
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to update bot count"
    });
  }
});

export default router;