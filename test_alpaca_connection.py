from alpaca.trading.client import TradingClient
from alpaca.trading.requests import MarketOrderRequest
from alpaca.trading.enums import OrderSide, TimeInForce
import time

# Using the credentials you provided
# You identified: d863658a-dd3a-420f-9b64-6f2ebabc10c1 as your API Key
API_KEY = "d863658a-dd3a-420f-9b64-6f2ebabc10c1"
API_SECRET = "PKF6YI2XTGU2U7HMBJV7S4M7TL"

def test_alpaca_connection():
    print("Starting Alpaca API Connection Test...")
    print("=" * 50)

    try:
        # Initialize the trading client
        trading_client = TradingClient(API_KEY, API_SECRET, paper=True)
        print("SUCCESS: Trading client initialized successfully")

        # Get account information
        account = trading_client.get_account()
        print("\nAccount Information:")
        print(f"  Account Status: {account.status}")
        print(f"  Account Number: {account.account_number}")
        print(f"  Buying Power: ${float(account.buying_power):,.2f}")
        print(f"  Cash Balance: ${float(account.cash):,.2f}")
        print(f"  Portfolio Value: ${float(account.portfolio_value):,.2f}")

        # Test: Get recent orders (should be empty for new paper account)
        orders = trading_client.get_orders()
        print(f"\n📋 Recent Orders: {len(orders)} orders found")

        # Test: Place a small test order (we'll use a very small quantity)
        print("\n🛒 Testing Trade Execution...")
        try:
            # Create a market order for 1 share of AAPL (very small test)
            market_order_data = MarketOrderRequest(
                symbol="AAPL",
                qty=1,
                side=OrderSide.BUY,
                time_in_force=TimeInForce.GTC
            )

            # Submit the order
            market_order = trading_client.submit_order(order_data=market_order_data)
            print(f"✅ Test Order Placed Successfully!")
            print(f"  Order ID: {market_order.id}")
            print(f"  Symbol: {market_order.symbol}")
            print(f"  Side: {market_order.side}")
            print(f"  Quantity: {market_order.qty}")
            print(f"  Status: {market_order.status}")

            # Wait a moment and check order status
            time.sleep(2)
            updated_order = trading_client.get_order_by_id(market_order.id)
            print(f"  Updated Status: {updated_order.status}")

            # Cancel the order to clean up (since it's a test)
            try:
                trading_client.cancel_order_by_id(market_order.id)
                print(f"  Order {market_order.id} cancelled (cleanup)")
            except Exception as cancel_error:
                print(f"  Note: Could not cancel order (may have already filled): {cancel_error}")

        except Exception as trade_error:
            print(f"⚠️  Trade test failed (this might be expected): {trade_error}")
            print("    This could be due to market hours, insufficient buying power, or symbol restrictions")

        print("\n" + "=" * 50)
        print("🎉 Connection test completed successfully!")
        print("✅ Your Alpaca API credentials are working correctly")
        return True

    except Exception as e:
        print(f"❌ Connection test failed: {e}")
        print("\n🔍 Troubleshooting tips:")
        print("  1. Verify your API key and secret are correct")
        print("  2. Ensure you're using the paper trading environment")
        print("  3. Check that your Alpaca account has trading permissions")
        print("  4. Make sure you're not exceeding rate limits")
        return False

if __name__ == "__main__":
    test_alpaca_connection()