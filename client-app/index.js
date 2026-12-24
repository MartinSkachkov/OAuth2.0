import express from "express";

const app = express();
const PORT = 4000;
const AUTH_SERVER_TOKEN_URL = "http://localhost:3000/token";
const TOKEN_REQUEST = {
  grant_type: "authorization_code",
  client_id: "demo-client",
  redirect_uri: "http://localhost:4000/callback",
  code_verifier: "my_fhvpjOVJho0J6xB0gVmqMZC4J85iAEg5HrWsBMXE",
};

app.use(express.json());

app.get("/callback", (_req, res) => {
  res.set("Cache-Control", "no-store");
  return res.type("html").send(`<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>OAuth client callback</title></head>
  <body>
    <h1>Hello from client!</h1>
    <p>The authorization server returned an authorization code. Exchange it for an access token:</p>
    <button id="exchange">Send token request</button>
    <pre id="result"></pre>
    <button id="decode" disabled>Decode access token</button>
    <pre id="decoded"></pre>
    <p>Decoding shows the JWT header and claims; it does not verify the signature. Signature verification requires the issuer's public key.</p>
    <script>
      const exchangeButton = document.querySelector("#exchange");
      const decodeButton = document.querySelector("#decode");
      const result = document.querySelector("#result");
      const decoded = document.querySelector("#decoded");
      const code = new URLSearchParams(window.location.search).get("code");
      let accessToken;
      if (!code) {
        exchangeButton.disabled = true;
        result.textContent = "No authorization code was found in the callback URL.";
      }
      exchangeButton.addEventListener("click", async () => {
        exchangeButton.disabled = true;
        result.textContent = "Requesting token...";
        try {
          const response = await fetch("/token-test", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code }),
          });
          const tokenResult = await response.json();
          result.textContent = JSON.stringify(tokenResult, null, 2);
          if (response.ok && typeof tokenResult.access_token === "string") {
            accessToken = tokenResult.access_token;
            decodeButton.disabled = false;
          }
        } catch (error) {
          result.textContent = error.message;
        }
      });
      decodeButton.addEventListener("click", () => {
        try {
          const parts = accessToken.split(".");
          if (parts.length !== 3) {
            throw new Error("The access token is not a JWT.");
          }
          const decodeSegment = (segment) => {
            const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
            const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
            const bytes = Uint8Array.from(atob(padded), (character) =>
              character.charCodeAt(0),
            );
            return JSON.parse(new TextDecoder().decode(bytes));
          };
          decoded.textContent = JSON.stringify({
            header: decodeSegment(parts[0]),
            payload: decodeSegment(parts[1]),
          }, null, 2);
        } catch (error) {
          decoded.textContent = "Could not decode JWT: " + error.message;
        }
      });
    </script>
  </body>
</html>`);
});

app.post("/token-test", async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (!req.body || typeof req.body.code !== "string" || !req.body.code) {
    return res.status(400).json({
      error: "invalid_request",
      error_description: "An authorization code is required.",
    });
  }

  let tokenResponse;
  try {
    tokenResponse = await fetch(AUTH_SERVER_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...TOKEN_REQUEST, code: req.body.code }),
    });
  } catch (error) {
    console.error("Could not reach the authorization server token endpoint:", error);
    return res.status(502).json({
      error: "token_endpoint_unavailable",
      error_description: "Could not reach the authorization server.",
    });
  }

  const tokenResult = await tokenResponse.json();
  return res.status(tokenResponse.status).json(tokenResult);
});

app.listen(PORT, () => {
  console.log(`Client listening at http://localhost:${PORT}`);
});
