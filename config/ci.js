module.exports = {
  googleClientID:
    "70265989829-0t7m7ce5crs6scqd3t0t6g7pv83ncaii.apps.googleusercontent.com",
  googleClientSecret: "8mkniDQOqacXtlRD3gA4n2az",
  mongoURI: "mongodb://127.0.0.1:27017/nodeAdvance_ci", // The container url and port where mongoDB is running
  cookieKey: "123123123",
  redisUrl: "redis://127.0.0.1:6379", // The container url and port where redis is running
};

/*

This set of env keys load when app runs in CI SERVER environment. 

Here googleClientID and googleClientSecret for DEV and CI can be same, But mongoDB and redis URL will be different and it comes from based on CI PROVIDER we are using so have to go and look in github actions documentation.

In CI mode the port should also be 3000 not 5000 so have to create new PORT env variable but will create it in .yaml file of CI.

*/
