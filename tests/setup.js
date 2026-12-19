jest.setTimeout(30000) // Here now every test get timeout of 30 sec

require('../models/User');  // Now mongoose in test env knows user model
 
const mongoose = require('mongoose');
const keys = require('../config/keys');

// Connect to mongoDB before every test file execute
mongoose.Promise = global.Promise;
mongoose.connect(keys.mongoURI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});
 
// After all tests in test file execute cleanup
afterAll(async () => {
  await mongoose.disconnect();
});

/*

It is a setup file which execute 1st by jest for every test file.

It is the right place to:

  1. Increase Jest's default timeout for Puppeteer/MongoDB operations.

  2. Register your Mongoose models so mongoose.model('User') and other models are available in tests/factories.

  3. Connect Mongoose to your test database and disconnect cleanly after all tests finish so Jest exits without hanging.

beforeAll(fn) and afterAll(fn) are lifecycle hooks that run once per test file (or once per describe block if placed inside one)—unlike beforeEach and afterEach, which run before and after every single test.

Here jest does not automatically knows about this file so we need to set a config for jest to forcefully tell jest that before loading any test file execute this setup.js file. This config will be done in package.json :: 

"jest":{
  "setupFilesAfterEnv": ["./tests/setup.js"]
},

To make our test runs with default timeout longer than 5000ms we can use :: 

jest.setTimeout(30000) -> sets Jest's default timeout for test blocks (test / it) and lifecycle hooks (beforeAll, afterAll, beforeEach, afterEach) to 30,000 milliseconds (30 seconds) instead of Jest's default 5,000 ms (5 seconds). 

*/