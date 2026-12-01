// Simple test to check if Alpaca connection works
const { testAlpacaConnection } = require('./artifacts/api-server/src/lib/alpaca');

testAlpacaConnection()
  .then(result => {
    console.log('Test Result:', result);
  })
  .catch(error => {
    console.error('Test Error:', error);
  });