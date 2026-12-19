const Buffer = require("safe-buffer").Buffer;
const Keygrip = require("keygrip");
const Keys = require("../../config/keys");
const keygrip = new Keygrip([Keys.cookieKey]);

module.exports = (user) => {
  // Convert session object into session string
  const sessionObject = {
    passport: {
      user: user._id.toString()
    },
  };
  const sessionString = Buffer.from(JSON.stringify(sessionObject)).toString(
    "base64",
  );

  // get session certificate from session string
  const sig = keygrip.sign("session=" + sessionString);

  // Return session data
  return {
    session: sessionString,
    sig: sig,
  };
};

/* 

A function to call for everytime a test involve creating a session. Here this factory also need user id to create sessionObject, It means in future this factory function might need user model. So passing a user id will create and return session corresponds to that user. 

The reason we have to do this user._id.toString() is because the mongoose model ._id is not a string but a object that contains id so without toString() result in wrong buffer. 

*/
