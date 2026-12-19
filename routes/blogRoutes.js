const mongoose = require("mongoose");
const requireLogin = require("../middlewares/requireLogin");
const cleanCache = require("../middlewares/clearCache");
// const { clearHash } = require("../services/cache");

const Blog = mongoose.model("Blog");

// Cache server file
require("../services/cache");

module.exports = (app) => {
  // Get the blog with id
  app.get("/api/blogs/:id", requireLogin, async (req, res) => {
    const blog = await Blog.findOne({
      _user: req.user.id,
      _id: req.params.id,
    });

    res.send(blog);
  });

  // Get all the blogs of logged-in user
  app.get("/api/blogs", requireLogin, async (req, res) => {
    //  const blogs = await Blog.find({_user: req.user.id}).cache() // Now the query enabled cache

    // Here now this query cache will fall under userId bucket which is top-level cacheKey.
    const blogs = await Blog.find({ _user: req.user.id }).cache({
      key: req.user.id,
    });

    res.send(blogs);
  });

  // Create a blog. Also now add cleanCache middleware to run after succesfull write operation is done.
  app.post("/api/blogs", requireLogin, cleanCache, async (req, res) => {
    const { title, content } = req.body;

    const blog = new Blog({
      title,
      content,
      _user: req.user.id,
    });

    try {
      await blog.save();

      // When user create a new blog post means existing user data in cache is stale now so purge it
      // clearHash(req.user.id);
      

      res.send(blog);
    } catch (err) {
      res.send(400, err);
    }
  });
};

/*

Let's start with caching on small route 1st which is get '/api/blogs'. In this api find all the blogs of user with user id as req.user.id. Now we need to determin the cache key 1st based on which we will store query result.

Let's consider the redis key to be the 'query' but we want query keys that are consistent but unique between query execution that is for 2 complete different user making request to this route they should get different blog and has different redis key. 

Right now there are 2 variable responsible for query 1st is 'req.query.user' which is id of user making request which is consistent and unique across different request of users and 'blog' which is collection mongoDB stored blog in but the blog name remain same across different request so will not use it as redis key.

So current setup :: 

 KEY      VALUE

 '123'    [blog , blog]
 '343'    [blog]
 '952'    []


Now before actually reaching out to mongoDB 1st check if any data available in cache server for cache key, If it does exist send it to client immediately else make request to mongoDB save it in cache server and send it to client.  

@@@@ NOTE :: The redis get function uses callback approach to return data from redis but in order to suspense code flow unless we get the data and avoid this callback we can promisify the redis helper functions using node built-in 'util' package. 

Here we got 3 problems, The cache server code is not reusable for another place have to copy paste a lot of code, Another problem when we create new blog after blogs data already stored and try to fetch blog again then it will still show stale blog data so expire needed. Another problem right now we are using only Blogs collection but in future lets say if comment collection also so cache key of req.user.id will not work. 

 To solve above issue ::

 (a). To solve reusable cache server code hook into mongoose query generation and execution process and make tweaks around mongoose interact with cache server as well. For this understand what mongoose queries are 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646848#content'

 (b). To solve cache invalidate problem redis provide built-in purge cache timeout for it. Also in write operation need to invalidate cache related to that write model. 

 (c). To solve cache key to be robust to work when new collection or query operations are introduced so we don't have to change cache key also we can use mongoose's query and convert them into string which contain also info about model and query option and use it as query key.

To customize 'exec' method we need to understand how mongoose query work 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646852#content'. Mongoose library itself is written using classical prototypical inheritance. See cache.js file. Now after updating the exec method of mongoose the 'find' mon blog and user will execute our custom 'exec' method.

@@@@ 

NOTE :: exec() is strictly a method on the Mongoose.Query class. Whether an operation uses exec() under the hood depends on whether the operation returns a Query builder instance or executes a direct database command. Read and update operations built on the Query interface use exec() when you call .exec() or await them ex find(), findOne(), updateOne(), findOneAndUpdate(), deleteOne() etc. But model write operation like create(), insertMany() calls mongoDb driver directly so no exec call under the hood. 

True Promise vs. Query object: Calling const q = User.find() gives you a Mongoose Query instance you can keep chaining (.where(), .select(), .populate()). Calling q.exec() dispatches the query to MongoDB and returns a standard Promise.


@@@@ 

Here right now the 'exec' method will run for every issued query means all query are cached which in future we dont want for all, As redis storage is expensive. So need to find way to make exec method filter out query to cache or not. 

So for this we can make every query can call a 'cache()' method which if called will make query cachable else not. 

Now we need to find a way to invalidate redis cache programatically and not whole cache only certain cache depend on write operation. 

@@@ 

NOTE :: The cache set and purge setup done in this project not necessary work on all project the cache system depends entirly on project structure

@@@

To handle programatically cache invalidate we need to go back to our cache storage schema. Right now our cahce system store data in key-value where key is combination of ( query + collectionName ). But now we should store all of our user data in seprate nested hashes. For this we can make our root key only userId or some user unique value and in value a nested hash which is different cache value for a particular in again key-value pair. FOR CLEAR VISUAL WATCH 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646880#content'.

This above approach allow me to invalidate or purge a section of cache in redis that belongs to user. So anytime a user create a new blog i will just look at userId cacheKey of that user and blow up the whole nested hash cache of that user. Again redis cache system depend on project to project. For purge the data on write we will just redis.del(hashKey) the cache data based on top-level cache key. 

Here this clearHash(key) function will purge all the data fall under key bucket which is redis top-level key. But having to write this clearCache(key) function in every code related to cache is a repeated task. So we need to find a way to write it once and it will work for all cahce routes. One of the way is to create a middleware which will run after actual route handler function is done executing as middleware is common piece of code for every route so we will create a middleware for this purge cached route. 

*/
