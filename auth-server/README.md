-authorizationRequests (index.js:19) 
    temporarily connects the authorization page to the login form. When /authorize is requested, the server creates a random request ID and    stores the client, redirect URI, state, PKCE challenge, scope, and     expiry under it. The form submits that ID to /login, so the server  can recover the original request after login.

-authorizationCodes (index.js:20)
  stores the short-lived, one-time code issued after successful login. /token looks up the code, checks the client, redirect URI, and PKCE verifier, then removes the code so it can’t be reused.

  renderLoginPage (index.js:40) builds and returns the HTML for the demo login screen. Express sends that HTML to the browser after /authorize has validated and saved the OAuth request.

The key connection is requestId:

/authorize creates a random ID and saves the pending request—client, redirect URI, state, PKCE challenge, and scope—in authorizationRequests (index.js:101).
The form includes that ID in a hidden field. The user doesn’t need to see or type it.
When the form is submitted to /login, the server reads the ID and uses it to find the pending request (index.js:115).
The other parts:

showError = false makes the error message optional. If the demo username or password is wrong, /login calls renderLoginPage(requestId, true) to show it.
method="post" submits the form fields in the request body to /login, rather than putting the password in the URL.
required asks the browser to check that the fields aren’t empty; the server still performs its own credential check.
The displayed alice / demo credentials are hard-coded for this learning demo.
requestId is just a handle for finding the pending request—it isn’t the client_id, OAuth state, or PKCE value. It’s generated from URL-safe random characters, which is why it can safely be placed in this HTML attribute.

----

Think of /authorize as the auth server’s front door: the client sends the browser here with its request, and this handler checks it before showing the login page. It does not create an access token.

### Line by line
In the /authorize handler:

app.get("/authorize", ...) registers a handler for browser GET requests to /authorize. OAuth clients send the browser here with parameters in the URL.

cleanExpiredEntries() removes expired, unfinished authorization requests and unused codes from the in-memory maps.

The stringParam(...) lines read the query parameters: requested response type, client ID, redirect URI, state, and PKCE challenge and method. The helper accepts only a single string; if a parameter is repeated, Express may parse it as an array, which this code treats as invalid.

scopeValue and scope handle the optional scope. If it’s omitted, the handler defaults to profile:read. If repeated, it returns an error.

clients.get(clientId) looks up the client in the app registry. The next check requires both a known client and an exact registered redirect URI. That prevents the server from redirecting authorization results to an arbitrary URL.

The first validation if requires response_type=code, a non-empty state of at most 256 characters, PKCE method S256, and a challenge with a plausible base64url length. This checks the challenge’s format, not whether it matches the verifier—that comparison happens later at /token.

scope.split(...) turns a space-separated scope string into individual scopes. The next check rejects any scope the server doesn’t support.

randomId() and authorizationRequests.set(...) create an opaque ID and save the validated request details—including state, redirect URI, scope, and PKCE challenge—for the login step. The record expires after five minutes.

Cache-Control: no-store asks browsers and intermediaries not to cache the page.

renderLoginPage(requestId) returns the login HTML. Its hidden request_id lets /login find the saved 
request after the user submits the form.

### Try it locally
There’s an important current-state detail: in your file, /login, /token, and the app.listen(...) startup code are commented out. So first, enable the app.listen(...) line at the bottom to run this endpoint. You’ll be able to test /authorize and see its login page, but submitting that form will fail until you enable or implement /login.


verifier: my_fhvpjOVJho0J6xB0gVmqMZC4J85iAEg5HrWsBMXE
challenge: KDyJKzFBcyj8at2GVNM2VWQuGbo7jyFVOF2CqAUVrcE

http://localhost:3000/authorize?response_type=code&client_id=demo-client&redirect_uri=http%3A%2F%2Flocalhost%3A4000%2Fcallback&scope=profile%3Aread&state=state-123&code_challenge=KDyJKzFBcyj8at2GVNM2VWQuGbo7jyFVOF2CqAUVrcE&code_challenge_method=S256