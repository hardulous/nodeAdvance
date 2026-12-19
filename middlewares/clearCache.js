const {clearHash} = require('../services/cache')

module.exports = async (req, res, next)=>{

    // Here after this middleware in chain there always will be route handler function which is always async so await it.
    await next()

    // Here omce above await call to next() which is executing async route handler is done then clear the cache.
    clearHash(req.user.id)

}

/**

Here the clear cache middleware to clear the cache after route handler execution is done. To avoid code repeation. Although middleware run before main route handler but since we want clearCache(key) to run only after succesfull write operation is done because sometime we dont want to clear cache if there is an error in write operation for this we tweak how next() function execute in middleware.

Here but in reality express's next() does not return the route handler's Promise: When next() runs, Express calls the next middleware or route handler (async (req, res) => { ... }). Express does not return that async function's Promise from next(); next() returns undefined. So clearHash() will run right away even if error in actual route handler function. 

Use this approach :: 

module.exports = (req, res, next) => {
  res.on('finish', () => {
    // Only purge if the write succeeded
    if (res.statusCode < 400) clearHash(req.user.id);
  });
  next();
};


 */