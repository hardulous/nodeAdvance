const puppeteer = require("puppeteer");
const sessionFactory = require("./factories/sessionFactory")
const userFactory = require("./factories/userFactory")
const Page = require("./helpers/page")

// Setup the scope of Browser and Page object
// let browser, page;
let page;

// Common setup code to execute before every test case
beforeEach(async () => {
  // Launch a browser and return that browser object
//   browser = await puppeteer.launch({
//     headless: false,
//   });

  // Create a browser tab or page inside that browser and return that page object
//   page = await browser.newPage();

  // Navigage to a route within a page
//   await page.goto("http://localhost:3000");

// Here the above code after having proxy available no need to write 
     page = await Page.build()
     await page.goto("http://localhost:3000");
});

// Common clean up code to execute after every test case
afterEach(async () => {
//   await browser.close(); 
    await page.close()  
});

// 1st test
test("The header has the correct text", async () => {
  // Now grab the element from above page using css selector
  const text = await page.$eval("a.brand-logo", (el) => el.innerHTML);

  // Now assert on that element
  expect(text).toEqual("Blogster");
});

test("Clicking login starts the oAuth flow", async () => {
  // Click on login button
  await page.click(".right a");

  // Get the current url of the page
  const url = page.url();

  // Assert the url on the page to be the google oAuth flow
  // Using .toMatch(regex) to see if url matches the pattern of oAuth url
  expect(url).toMatch(/accounts\.google\.com/);
});

test("When signed in, shows logout button", async () => {
//   // Simulate login by fake session and session certifficate on cookie.

//   // Create a test user 
//   const user = await userFactory() 

//   // Creating session around user 
//   const { session, sig } = sessionFactory(user)

//   // Set the session string and session signature on the chromium instance cookie. Since cookie is associated with pages with domain so make sure to navigate to app page before setting the cookie which we are already doing in beforeEach().
//   await page.setCookie({ name: "session", value: session });
//   await page.setCookie({ name: "session.sig", value: sig });

//   // Now refresh the page to simulate we are coming back from oAuth flow after success login.
//   await page.reload();

  // Now assert logout button is shown

  //   const text = await page.$eval('a[href="/auth/logout"]', el=> el.innerHTML);
  //   expect(text).toEqual("Logout")

  // Here the above test failed with error : failed to find element matching selector "a[href="/auth/logout"]", Because the test code execute as fast as possible and since we have refreshed by which we try to access the logout button while the page being load.

  // To solve above issue and wait the test for element to appear in dom then proceed further.
//   await page.waitForSelector('a[href="/auth/logout"]', { visible: true });

//   const text = await page.$eval('a[href="/auth/logout"]', (el) => el.innerHTML);
//   expect(text).toEqual("Logout");

  // Login by new way
  await page.login()
  
  // Assert login 
  const text = await page.getContentsOf('a[href="/auth/logout"]')
  expect(text).toEqual("Logout");

});

/*

@@@@ NOTE :: Puppeteer documentation 'https://pptr.dev/guides/what-is-puppeteer'

1. The reason this test file name is header is because it tests the header or navbar of our application and make sure it works as expect.  

2. To interact with virtual web browser for testing we have to use puppeteer. When we require puppeteer into a test file we get bunch of functions with it, One of which we can call to create a new browser window or instance of chromium etc and returns a javascript object that represent that running browser we call browser object. The browser object provides a function to create new browser tab and return a javscript object that represent that running tab or page we call page object. 

3. Every function and code related to puppeteer is async. By default when we launch browser by puppeteer a browser tab is automatically created for us but it is good practice to create new tab always.

By default browser launch in headless mode that is without GUI. By headless:false the browser GUI will also be shown.

In a normal test by puppeteer we open a browser -> page -> navigate to some route within the page -> test assertion on that page -> close the browser. For assertion on a page we can use the Page object from puppeteer. 

4. The $eval(selector , pageFunction) finds the 1st matching element on the page based on selected and runs the pageFunction inside browser context with that element. 

Here behind the scene the for code :: page.$eval('a.brand-logo', (el)=> el.innerHTML). 

 Puppeteer take this line of code from js env to running chromium instance. Here the jest test runner is executed in js env but when puppeteer launch the chromiun instance it execute outside this js env in different process.
 
 So whatever code we write in puppeteer like creating a new page, navigating to route, assertion on that page etc does not execute in js env but puppeteer takes that code, serialize it and communicate it from js env to chromiun running instance. 

 In chromium instance it get parsed back to actual js code and evaluated inside the same browser instance. 

@@@@@  WATCH THIS FOR BETTER UNDERSTAND 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646920#content'
@@@@@

5. Here right now the initial line of code which is launching a browser, Creating a page in that browser, navigating to certain route. These codes is something we want for every test case to have so to avoid code repeation we will use BeforeEach() hook. 

A beforeEach(fn) is a lifecycle hook that runs fn automatically before every test in the current file, Used for test setup—like launching a fresh browser/page or resetting state—so each test starts from a clean slate instead of sharing leftover state from a previous test.

6. After every test case is done running we need to close the running chromium or browser instance. For this we will use afterEach() hook which execute callback fn after every test case is run weather passed or failed, Used for cleanup and teardown (closing a browser/page, clearing mocks, resetting test data, or stopping timers) so open handles do not leak and one test does not pollute the next. 

7. Here for test when user click on login we need to assert user click on login button which will redirect us to oAuth google flow. The google login can have any ui so we can't assert it because that ui is not made by us it can change in future but URL which is 'https://accounts.google.com' will remain that so will assert it. 

In Puppeteer, page.click(selector, options) finds the first element matching selector and click on it. page.url() is a synchronous method on a Page instance that returns the current URL of the page. 

8. Now we need to test if user is succesfully logged-in by oAuth flow. In our app when user click on login button and oAuth is success then that login button disappear and My Blogs and Logout button will be shown so need to assert that.

  But one issue. Although we can also automate and write code to navigate and assert click on account on oAuth flow page but it will work only in our local machine setup. In future if we put our code to CI pipeline which will execute test case in different env by which we never logged in goggle then google will start showing us captcha for which we cannot write puppeteer code, So have to find a solution to test login without going in oAuth google server.

  We need to find solution in a way we dont have to change our server / api code just to make test passed. One solution is we somehow fake the logged-in session and convince our server that the chromium browser is logged into the app. 

  Here currently in our backend code passport is responsible for handling the google oAuth flow and cookie for maintaining session on user to flag him authenticated. In our current flow user hit login /auth/google which will be send to google and it return the user's profile in our backend and we create a brand new user inside our database and to identify same user for future request we set some info on user cookie. The browser store that cookie and attach to every follow up request. 

  Now to simulate the fake loggin in our app for testing we just need to set fake session on user cookie on browser so every follow up request can use that fake cookie session. For this we 1st need to know what type of value stored in cookie session. WATCH THIS 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646938#content' and 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646942#content'

  So we will in our test on a page -> Take an existing ID which db knows and generate a fake sessiobn object with it -> Sign the session object with keygrip to avoid malicious decryption -> Set that session and signature on our page instance as cookie -> Ready for follow up request testing.. 
  
  NOTE :: We are taking ID as session object data because this is what our app is also dealing with, If in future it is any other property than ID then have to deal with it. HOW SESSION SIGNATURE WORKS 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646946#content'.

9. In Puppeteer, setCookie() injects a cookie directly into the browser's cookie jar so they are sent on subsequent requests

10. In Puppeteer, page.waitForSelector(selector, options) waits until at least one element matching selector appears in the DOM (and satisfies visibility/hidden/removal options). 

11. Now most of our future tests around blog, upload etc require authenticated user so instead of re-writing the above authentication test case we will extract that code and put it in FACTORY FUNCTION.

A factory function is a function that assemble some data and return it immediatly. So we can use them to create lot of data without having to write code for them again and again. In our app we will have 2 factory Session Factory and User Factory to extract the logic of creating new user for testing and creating a login session around that user. 

But still we need to extract rest of the authentication logic and make it a reusable. For this one approach is 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646970#questions/9100362', Since rest of authentication code require only page object so why not add a login() custom method on page instance itself, Just like we add in mongoose Query class the .cache() method. 

Another approach is 'https://www.udemy.com/course/advanced-node-for-developers/learn/lecture/9646974#content', Creating a custom page class in which we pass actual page class instance as a argument to constructor and now the custom page class will have a login() method inside which we can access that page instance method like setCookie(), reload() etc. But this approach require underlying page instance in custom page class for every auth test. 

Best approach is to use Proxies. A proxy is like lets say we have a library Greetings class which contain method to greet in english() and spanish(). Now new feature required german() and french() to cover but we cannot modify the library Greetings class, So create another class called MoreGreetings. Now we need to create 2 instance to use both feature but in order to do it using 1 instance only we can add a guard for combine access to them using PROXY. 

So now we will create a custom page class for it. 

*/
