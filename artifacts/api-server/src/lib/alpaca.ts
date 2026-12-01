import Alpaca from "@alpacahq/alpaca-trade-api";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Get credentials from environment variables
const apiKey = process.env.ALPACA_API_KEY;
const apiSecret = process.env.ALPACA_API_SECRET;
const baseUrl = process.env.ALPACA_BASE_URL || "https://paper-api.alpaca.markets";

// Validate required credentials
if (!apiKey || !apiSecret) {
  throw new Error("ALPACA_API_KEY and ALPACA_API_SECRET must be set in .env file");
}

const alpaca = new Alpaca({
  keyId: apiKey,
  secretKey: apiSecret,
  paper: true,
  baseUrl,
});

export { alpaca };

// Test function to verify connection
export async function testAlpacaConnection() {
  try {
    const account = await alpaca.getAccount();
    console.log('✅ Alpaca Connection Test Results:');
    console.log('  Status:', account.status);
    console.log('  Account Number:', account.account_number);
    console.log('  Buying Power:', account.buying_power);
    console.log('  Cash:', account.cash);
    console.log('  Portfolio Value:', account.portfolio_value);
    return { success: true, account };
  } catch (error) {
    console.error('❌ Alpaca Connection Test Failed:', error.message);
    return { success: false, error: error.message };
  }
}

// Simple test trade function
export async function executeTestTrade() {
  try {
    // Get current BTC price (if available via Alpaca, though they might not have crypto)
    // For demonstration, we'll just check account and simulate
    const account = await alpaca.getAccount();
    console.log('Pre-trade Buying Power:', account.buying_power);

    // Place a very small market order for a stock (example: AAPL)
    // Note: This is a paper trade, no real money involved
    const order = await alpaca.createOrder({
      symbol: 'AAPL',
      qty: 1, // 1 share
      side: 'buy',
      type: 'market',
      time_in_force: 'gtc'
    });

    console.log('✅ Test Trade Executed:');
    console.log('  Order ID:', order.id);
    console.log('  Symbol:', order.symbol);
    console.log('  Side:', order.side);
    console.log('  Qty:', order.qty);
    console.log('  Status:', order.status);

    // Wait a moment then check order status
    await new Promise(resolve => setTimeout(resolve, 2000));
    const updatedOrder = await alpaca.getOrder(order.id);
    console.log('  Final Status:', updatedOrder.status);

    return { success: true, order: updatedOrder };
  } catch (error) {
    console.error('❌ Test Trade Failed:', error.message);
    return { success: false, error: error.message };
  }
}