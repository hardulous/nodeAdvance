const puppeteer = require("puppeteer");
const userFactory = require("../factories/userFactory");
const sessionFactory = require("../factories/sessionFactory");

class CustomPage {
  // Static method to combine both custom page and page of puppetter using proxy and return it
  static async build() {
    const browser = await puppeteer.launch({
      // headless: false,  // No longer needed in CI server env as we cannot see the browser there. 
      headless: false,
      args: ['--no-sandbox']  // It just a setting that needs to be done for CI env to run our tests without any issue. 
    });
    const page = await browser.newPage();
    const customPage = new CustomPage(page, browser);

    // return new Proxy(customPage, {
    //   get: function (target, property) {
    //     return target[property] || page[property] || browser[property];
    //   },
    // });

    // to solve private memeber issue in page and browser class
    return new Proxy(customPage, {
      get: (target, property) => {
        if (target[property]) return target[property];

        let value = browser[property];
        if (value instanceof Function) {
          return (...args) => value.apply(browser, args);
        }

        value = page[property];
        if (value instanceof Function) {
          return (...args) => value.apply(page, args);
        }
      },
    });
  }

  // Execute when create instance of this custom page to set the actual puppeteer page in it
  constructor(page, browser) {
    this.page = page;
    this.browser = browser;
  }

  // Our custom login method
  async login() {
    // Simulate login by fake session and session certifficate on cookie.

    // Create a test user
    const user = await userFactory();

    // Creating session around user
    const { session, sig } = sessionFactory(user);

    // Set the session string and session signature on the chromium instance cookie. Since cookie is associated with pages with domain so make sure to navigate to app page before setting the cookie which we are already doing in beforeEach().
    await this.page.setCookie({ name: "session", value: session });
    await this.page.setCookie({ name: "session.sig", value: sig });

    // Now refresh the page to simulate we are coming back from oAuth flow after success login.
    await this.page.reload();
    await this.page.waitForSelector('a[href="/auth/logout"]', {
      visible: true,
    });

    // After succesfully login user is redirected to /blogs route
    await this.page.goto("http://localhost:3000/blogs")
  }

  // No longer needed with new this proxy way solved the private memeber issue
//   close() {
//     this.browser?.close();
//   }

  // Simplifed version of get content of element
  async getContentsOf(selector){
    return await this.page.$eval(selector, (el) => el.innerHTML)
  }   

}

module.exports = CustomPage;

/*

Custom page class that contain all of puppeteer page class access and our custom login flow to make it reusable using proxy offcourse.  

Here we need browser object as well because page is created by it. Reason we add browser in proxy because in every test we have to repeat launching a browser, creating page on it and at end close it. So why not add it in same object that have access to all of these.

Here page instance also contain .close() method which throws error :: Cannot read private member #primaryTarget from an object whose class did not declare it. So we create a custom close method in custom class that uses underlying browser object.

Now A single page variable have access to everything in browser, page and custom page methods.

@@@ 

NOTE we get error ::  Some underlying properties, like page.goto and browser.close, have been made #private, which throws an error when using a Proxy due to the value of this inside the get trap: "TypeError: Cannot read private member from an object whose class did not declare it. 

To solve this have to use combination of those method with this apply method.

@@@@

There are some methods in page instance like $eval(), goto() etc which have long syntax to write everytime so lets create helper functio of them on same class.

--no-sandbox tells Chrome to turn off its security sandbox. On CI servers and in Docker, Chrome often won't start at all with the sandbox on, so this flag is a common workaround

*/
