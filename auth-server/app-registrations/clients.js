// Public client: it still uses client_id; PKCE is used instead of a client secret, since it is NOT a server-side web app.
export const clients = new Map([
  [
    "demo-client",
    {
      client_id: "demo-client",
      redirectUris: ["http://localhost:4000/callback"],
    },
  ],
]);
