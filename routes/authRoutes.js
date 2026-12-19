const passport = require('passport');

module.exports = app => {

  // To start oAuth login
  app.get(
    '/auth/google',
    passport.authenticate('google', {
      scope: ['profile', 'email']
    })
  );

  // To redirect user after oAuth is done
  app.get(
    '/auth/google/callback',
    passport.authenticate('google'),
    (req, res) => {
      res.redirect('/blogs');
    }
  );

  // To logout current user
  app.get('/auth/logout', (req, res) => {
    req.logout();
    res.redirect('/');
  });

  // To get logged-in user details
  app.get('/api/current_user', (req, res) => {
    res.send(req.user);
  });
};
