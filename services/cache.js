const mongoose = require("mongoose");
const redis = require("redis");
const util = require("util");
const Keys = require('../config/keys')

// const redisUrl = "redis://127.0.0.1:6379";
const redisUrl = Keys.redisUrl 

const client = redis.createClient(redisUrl);
// client.get = util.promisify(client.get);
client.hget = util.promisify(client.hget);

// Get reference of default exec method defined by mongoose before overriding it.
const exec = mongoose.Query.prototype.exec;

// Creating custom cache method on every query which when execute make cache
mongoose.Query.prototype.cache = function (options = {}) {
  this.useCache = true; // A flag to enable cache on query

  this.hashKey = JSON.stringify(options.key || ""); // Set the top-level cacheKey for redis and also it should be only primitive type so using stringify for it

  return this; // Enable chaining (e.g., User.find().cache().exec())
};

// Override default exec method of mongoose
mongoose.Query.prototype.exec = async function () {
  //   console.log(`I am about to run a query`);

  // Log to see what query look like and this collection name
  //   console.log(
  //     "The query and collection",
  //     this.getQuery(),
  //     this.mongooseCollection.name,
  //   );

  // Now cache only if cache flag enabled
  if (!this.useCache) {
    return exec.apply(this, arguments);
  }

  // Create the cache key
  const key = JSON.stringify(
    Object.assign({}, this.getQuery(), {
      collection: this.mongooseCollection.name,
    }),
  );

  //   console.log("Cache key", key);

  // 1. See if value for this key exist in redis
  // const cacheValue = await client.get(key);

  const cacheValue = await client.hget(this.hashKey, key); // First access the hash with root hashKey this.key and then inside hash value by cache key

  // 2. If cache value exist return that
  if (cacheValue) {
    // console.log(cacheValue);

    // Doing just this will not work because we need to return mongoose instance not json.
    // const doc = new this.model(JSON.parse(cacheValue)) // This will also not work because the return value can be array as well.

    // Condition to hydrate mongoose document
    const doc = JSON.parse(cacheValue);

    const cachedResult = Array.isArray(doc)
      ? doc.map((d) => new this.model(d))
      : this.model(doc);

    return cachedResult;
  }
  // 3. Else if cache value not exist run the original query to mongoDB
  const result = await exec.apply(this, arguments);
  //   console.log(result)

  // Store in redis
  // client.set(key, JSON.stringify(result), "EX", 10); // Expiry after 10 sec
  console.log("Lets cache");
  client.hset(this.hashKey, key, JSON.stringify(result)); // Now set the hash field value
  client.expire(this.hashKey, 10); // sets a 10-second TTL on the entire hashKey

  // The result comes from exec so it is mongoose instance so it will work
  return result;

  // 4.
};

module.exports = {
  // Hera a function that will take top-level hashKey and purge the cache nested hash data under it
  clearHash(hashKey) {
    client.del(JSON.stringify(hashKey || "")); // Handle the case of only primitive and empty hash key can be passed.
  },
};

/*

This is helper file which contain code related to cahce server.

When overriding exec method of mongoose prototype we should always use normal function not arrow once because arrow function loses the 'this' reference value. this in exec is the query being executed. 

The 'this.getQuery()' (or its alias getFilter()) is a built-in method on the Query instance that returns the raw selection filter (the conditions) attached to that specific query. And to get collection name we use 'this.mongooseCollection.name'.  

So for cache key inside redis we will use combine query object with collection name and use it as key. 

Here in real-world anytime we are overwriting an existing function inside library like mongoose's exec method we have to be very aware of what value we are modifying and returning. So the exec function exepct to return a promise that resolve to a mongoose document instance. That's why we are getting 'Error: Failed to deserialize user out of session'. 

The reason it is problem as redis can store only string type data so there is no way it is storing mongoose document in it. As a result we cannot return back mongoose document from redis back from exec method which is a problem, So have to find a way for it. 

Here this 'this.model(obj)' is the mongoose model class which is used to covert raw object back to mongoose document instance in case of single document but if query supposed to return multiple object then have to use 'this.model()' for every object of array. 

Since every query need to have 'cache()' method so need to modify prototype.

Now to purge or invalidate the cache in redis we will use expiry TTL in redis. But when ay write operation happens we need that cache to be invalidated without waiting for redis TTL expiry, For this we have to programatically purge the cache data related to write in redis. 

To implement new redis cache system, we will accept options parameter in cache() and reason options is because in future we can instead of userId can use blogId, commentId etc as redis top-level key. Since now we are dealing with hash as value in redis so have to use hget and hset.

Now to purge the cache in redis programatically on write operation we are creating or exporting a function. 

Now the redis url will be different based on DEV, CI and PROD.

*/
