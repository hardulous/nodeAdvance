const Page = require("./helpers/page");

let page;

beforeEach(async () => {
  page = await Page.build();
  await page.goto("http://localhost:3000");
});

afterEach(async () => {
  await page.close();
});

// test('When logged in, can see blog create form', async ()=>{
//     // All our blog tests require user to be logged in always
//     await page.login()

//     // Click the red + button to open the blog creation form
//     await page.click('a.btn-floating')

//     // Assert the form elment to be visible
//     const label = await page.getContentsOf('form label');
//     expect(label).toEqual('Blog Title')
// })

// Group related test of logged in
describe("When logged in", () => {
  // Common setup code to execute before each test execute inside this block
  beforeEach(async () => {
    await page.login();
    await page.click("a.btn-floating");
  });

  test("Can see blog create form", async () => {
    const label = await page.getContentsOf("form label");
    expect(label).toEqual("Blog Title");
  });

  describe("And using invalid inputs", () => {
    beforeEach(async () => {
      await page.click("form button");
    });

    test("The forms shows an error message", async () => {
      const titleError = await page.getContentsOf(".title .red-text");
      const contentError = await page.getContentsOf(".content .red-text");
      expect(titleError).toEqual("You must provide a value");
      expect(contentError).toEqual("You must provide a value");
    });
  });

  describe("And using valid inputs", () => {
    beforeEach(async () => {
      await page.type(".title input", "Fake Blog Title");
      await page.type(".content input", "Fake Blog Content");
      await page.click("form button");
    });

    test("Submitting takes user to review screen", async () => {
      const text = await page.getContentsOf("h5");
      expect(text).toEqual("Please confirm your entries");
    });

    test("Submitting then saving add blogs to index page", async () => {
      await page.click("button.green");
      await page.waitForSelector(".card");

      const title = await page.getContentsOf(".card-title");
      const content = await page.getContentsOf("p");

      expect(title).toEqual("Fake Blog Title");
      expect(content).toEqual("Fake Blog Content");
    });
  });
});

// Group related test of not logged in
describe("When not logged in", () => {
  test("User cannot create blog post", async () => {
    // Puppeteer take the inside callback function, convert it into a string, pass it over to chromium instance which will execute it and return the result back to jest test.
    const result = await page.evaluate(async () => {
      return fetch("/api/blogs", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: "Fake Title", content: "Fake Content" }),
      }).then((res) => res.json());
    });

    // Assert the blog create failed
    expect(result).toEqual({ error: "You must log in!" });
  });

  test("User cannot get a list of blogs", async () => {

    // Here same this get request will be executed in chromium instance 
    const result = await page.evaluate(async () => {
      return fetch("/api/blogs", {
        method: "GET",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
      }).then(res=> res.json())
    });

    // Assert the get blogs failed
    expect(result).toEqual({error: "You must log in!"})

  });
});

/*

This test file contain all tests related to blog CRUD etc. In blog test we wil follow pattern open browser -> Go to login page and login successfully -> Navigate to /blog route -> Test and assert anything related to blogs. 

In our frontend after login is done we are redirected to /blogs route but in our custom class setup after fake login user stay in / home route which we have to change now. 

In blog tests there are 2 types of tests :: 

 (a). Logged In => Tests like can see the create blog form in app, Create new blog using valid inputs on form, Create new blog using invalid input on form etc. 

 (b). Not Logged In => Creating a blog unauthenticated, Viewing a blog unauthenticated etc.
 
Here there can be some no of tests that need same initial setup code like page.login() etc. For this writing same code again and again instead we can use combination of describe block + beforeEach features in jest.

A describe block (describe("name", () => { ... })) groups related tests (test / it) together into a logical suite and lets you scope lifecycle hooks (beforeAll, afterAll, beforeEach, afterEach) to just that group of tests. And beforeEach() hook can be used to execute common code for that describe block tests. A describe block can be nested as well with beforeAll, afterAll etc have scope restricted to it. 

In case of valid input we need to type in input field present in form of the page for this we can use puppeteer's page.type(selector, text, options). It finds an element matching selector and types text into it one character at a time—firing real DOM keyboard and input events (keydown, keypress/input, keyup) for each character.

Here for the test of create blog post, The actual blog post is created and after that it takes app some time to redirect back to /blog route and do re-rendering on new blog list, For async operation happening on test the puppeteer by-default will not wait for it so we need to use function like page.waitForSelector(selector) function again for this type of async test. 

Here right now everything is working perfect. But for testing the not logged in cases like cannot create or view blog post if not logged-in. Now testing this can be challenge because our react app itself does not show element to do above things when user is not signed in. Also we need to secure the API INTERACTION between our browser or client and express server when not authenticated. 

All though we already has handled this case in frontend but better to test and protect backend as well. To implement this we will make chromium browser make the direct API request and have it failed or blocked to test the unauthenticated login test. 

So we will write test go to localhost:3000/ -> Somehow create a post request that tried to create a blog -> Assert that the request result in an error. The difficult step is how to make direct api request from our chromium browser, For this need to look at api request logic 1st on how to create a post. So to create post ::

Since we need to make request code execute in chromium instance so using fetch instead of axios because fetch is part of js ES6 and axios is external package ::

  fetch('/api/blogs', {
    method: 'POST',
    credentials: 'same-origin',
    headers:{
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ title, content })    
  })

credentials: "same-origin" (default): Sends cookies only when the request URL shares the exact same origin (scheme, host, port). Adding cookies with unauthenticated request make test more real.

Now put this request on browser terminal console when user is logged in the blog will be created with 200 request but if not logged in then it will show 401 error. 

Now to run arbitrary js inside chromium instance we can use page.evaluate(), In Puppeteer, page.evaluate(pageFunction, ...args) runs a JavaScript function inside the Chromium page context (with access to window, document, localStorage, cookies, and page network context) and returns its resolved value back to your test file. 

If pageFunction is async or returns a Promise, page.evaluate() waits for it to settle before resolving in Node.js.

Now similar to create blog test now the get blog test to not show unauthenticated user the blog posts. The request is :: 

  fetch('/api/blogs', {
    method: 'GET',
    credentials: 'same-origin',
    headers:{
      'Content-Type': 'application/json'
    },    
  })

*/
