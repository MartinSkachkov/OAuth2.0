import { createHash } from "node:crypto";
import express from "express";
import { exportJWK, SignJWT } from "jose";
import { clients } from "./data/app-registrations/clients.js";
import {
  authorizationCodes,
  authorizationRequests,
  cleanExpiredEntries,
} from "./data/authorization/authorization.js";
import { loadKeys } from "./keys/key-pair-loader.js";
import { randomId, stringParam } from "./utilities.js";

const app = express();
const PORT = 3000;
const ISSUER = `http://localhost:${PORT}`;
const RESOURCE_AUDIENCE = "demo-resource-server";
const KEY_ID = "demo-key-1";
const CODE_LIFETIME_MS = 5 * 60 * 1000;
const ACCESS_TOKEN_LIFETIME_SECONDS = 5 * 60;
const DEMO_USER = { sub: "alice", username: "alice", password: "demo" };
const SUPPORTED_SCOPES = new Set(["profile:read"]);

app.use(express.urlencoded({ extended: false })); // header Content-Type: application/x-www-form-urlencoded

function renderLoginPage(requestId, showError = false) {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Demo authorization server</title></head>
  <body>
    <h1>Sign in to continue</h1>
    <p>Demo account: <code>alice</code> / <code>demo</code></p>
    ${showError ? "<p>Incorrect username or password.</p>" : ""}
    <form method="post" action="/login">
      <input type="hidden" name="request_id" value="${requestId}">
      <label>Username <input name="username" value="alice" required></label>
      <label>Password <input name="password" type="password" required></label>
      <button type="submit">Sign in and authorize</button>
    </form>
  </body>
</html>`;
}

function sendOAuthError(res, status, error, errorDescription) {
  res.set("Cache-Control", "no-store");
  res.set("Pragma", "no-cache");
  return res.status(status).json({
    error,
    error_description: errorDescription,
  });
}

app.get("/authorize", (req, res) => {
  cleanExpiredEntries();

    // todo: make this function into smaller ones

  const responseType = stringParam(req.query.response_type);
  const clientId = stringParam(req.query.client_id);
  const redirectUri = stringParam(req.query.redirect_uri);
  const state = stringParam(req.query.state);
  const codeChallenge = stringParam(req.query.code_challenge);
  const codeChallengeMethod = stringParam(req.query.code_challenge_method);
  const scopeValue = req.query.scope;

  if (scopeValue !== undefined && typeof scopeValue !== "string") {
    return res.status(400).send("Invalid authorization request.");
  }
  const scope = typeof scopeValue === "string" ? scopeValue : "profile:read";

  const client = clients.get(clientId);
  if (!client || !client.redirectUris.includes(redirectUri)) {
    return res.status(400).send("Unknown client or redirect URI.");
  }

  if (
    responseType !== "code" ||
    !state ||
    state.length > 256 ||
    codeChallengeMethod !== "S256" ||
    !/^[A-Za-z0-9_-]{43,128}$/.test(codeChallenge)
  ) {
    return res.status(400).send("Invalid authorization request.");
  }

  const requestedScopes = scope.split(/\s+/).filter(Boolean);
  if (requestedScopes.some((requestedScope) => !SUPPORTED_SCOPES.has(requestedScope))) {
    return res.status(400).send("Unsupported scope.");
  }

  const requestId = randomId();
  authorizationRequests.set(requestId, {
    clientId,
    redirectUri,
    state,
    scope: requestedScopes.join(" "),
    codeChallenge,
    expiresAt: Date.now() + CODE_LIFETIME_MS,
  });

  console.log(authorizationRequests);

  res.set("Cache-Control", "no-store");
  return res.type("html").send(renderLoginPage(requestId));
});

// app.post("/login", (req, res) => {
//   cleanExpiredEntries();

//   const requestId = stringParam(req.body.request_id);
//   const authorizationRequest = authorizationRequests.get(requestId);
//   if (!authorizationRequest) {
//     return res.status(400).send("Authorization request expired or not found.");
//   }

//   if (
//     stringParam(req.body.username) !== DEMO_USER.username ||
//     stringParam(req.body.password) !== DEMO_USER.password
//   ) {
//     res.set("Cache-Control", "no-store");
//     return res
//       .status(401)
//       .type("html")
//       .send(renderLoginPage(requestId, true));
//   }

//   authorizationRequests.delete(requestId);
//   const code = randomId();
//   authorizationCodes.set(code, {
//     ...authorizationRequest,
//     userId: DEMO_USER.sub,
//     expiresAt: Date.now() + CODE_LIFETIME_MS,
//   });

//   const callback = new URL(authorizationRequest.redirectUri);
//   callback.searchParams.set("code", code);
//   callback.searchParams.set("state", authorizationRequest.state);
//   res.set("Cache-Control", "no-store");
//   res.set("Pragma", "no-cache");
//   return res.redirect(callback.toString());
// });

// app.post("/token", async (req, res) => {
//   cleanExpiredEntries();

//   const grantType = stringParam(req.body.grant_type);
//   const code = stringParam(req.body.code);
//   const clientId = stringParam(req.body.client_id);
//   const redirectUri = stringParam(req.body.redirect_uri);
//   const codeVerifier = stringParam(req.body.code_verifier);

//   if (grantType !== "authorization_code") {
//     return sendOAuthError(res, 400, "unsupported_grant_type", "Use authorization_code.");
//   }

//   const authorizationCode = authorizationCodes.get(code);
//   if (authorizationCode) authorizationCodes.delete(code);

//   if (
//     !authorizationCode ||
//     authorizationCode.clientId !== clientId ||
//     authorizationCode.redirectUri !== redirectUri
//   ) {
//     return sendOAuthError(res, 400, "invalid_grant", "Authorization code is invalid.");
//   }

//   if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) {
//     return sendOAuthError(res, 400, "invalid_grant", "PKCE verification failed.");
//   }

//   const verifierChallenge = createHash("sha256")
//     .update(codeVerifier)
//     .digest("base64url");
//   if (verifierChallenge !== authorizationCode.codeChallenge) {
//     return sendOAuthError(res, 400, "invalid_grant", "PKCE verification failed.");
//   }

//   const accessToken = await new SignJWT({ scope: authorizationCode.scope })
//     .setProtectedHeader({ alg: "RS256", kid: KEY_ID, typ: "JWT" })
//     .setIssuer(ISSUER)
//     .setSubject(authorizationCode.userId)
//     .setAudience(RESOURCE_AUDIENCE)
//     .setIssuedAt()
//     .setExpirationTime(`${ACCESS_TOKEN_LIFETIME_SECONDS}s`)
//     .sign(privateKey);

//   res.set("Cache-Control", "no-store");
//   res.set("Pragma", "no-cache");
//   return res.json({
//     access_token: accessToken,
//     token_type: "Bearer",
//     expires_in: ACCESS_TOKEN_LIFETIME_SECONDS,
//     scope: authorizationCode.scope,
//   });
// });

// app.get("/.well-known/jwks.json", async (req, res) => {
//   const publicJwk = await exportJWK(publicKey);
//   publicJwk.kid = KEY_ID;
//   publicJwk.alg = "RS256";
//   publicJwk.use = "sig";

//   res.set("Cache-Control", "public, max-age=300");
//   return res.json({ keys: [publicJwk] });
// });

// app.get("/", (req, res) => {
//   res.type("text").send("Demo OAuth authorization server is running.");
// });

// const { privateKey, publicKey } = await loadKeys();

app.listen(PORT, () => {
  console.log(`Authorization server listening at ${ISSUER}`);
});
