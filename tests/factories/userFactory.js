const mongoose = require('mongoose')
const User = mongoose.model('User')

module.exports = ()=>{
    return new User({}).save() // Return a promise 
}

/*

A factory function to create new user from user model of our app, save it in mongoDB and return to be used with sessionFactory to create session around that user.

Here the User model schema consist of googleId and displayName which is retrived from google oAuth flow, Since in our own test case we are not doing the actual oAuth flow login so we need to create a fake these 2 properties to create a fake user for test only. Since our app not making use of these 2 properties so not passing them to create new user.

But there is issue if we run this test we will get error that mongoose has no idea what model user is. Because whenever we run jest it start a new node environment or process, Then it will search our whole project for file with extension .test.js. So all of our test case files execute in complete different process then our actual app code. 

And here above we are trying to access mongoose and model user without even connected to mongo and having created the User model we will get error because that code is present in server side index.js not in this test case file.

*/