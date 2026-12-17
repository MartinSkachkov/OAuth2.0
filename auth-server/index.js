import express from "express";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import {randomBytes, createHash} from "crypto";
import { SignJWT, exportJWK, importPKCS8, generateKeyPair, exportPKCS8, exportSPKI } from "jose";
import {loadKeys} from "./keys/key-pair-loader.js"
const app = express();

// setup middleware
app.use(bodyParser.urlencoded({extended: false})); // header Content-Type: application/x-www-form-urlencoded
app.use(bodyParser.json()); // header Content-Type: application/json 
app.use(cookieParser()); // Reads the incoming Cookie header from requests and turns it into an object on req.cookies

// in-memory storage
const clients = new Map();
const authorizationCodes = new Map();
const refreshTokens = new Map();

// app registration
clients.set("demo-client", {
    client_id: "demo-client",
    redirectUris: ["http://localhost:4000/callback"]
});


const ISSUER = "http://localhost:3000";
const KEY_ID = "demo-key-1";

function base64url(input){
    return input.toString("base64url")
}

function sha256Base64url(str) {
  const hash = createHash("sha256").update(str).digest();
  return base64url(hash);
}

function generateCode() {
    return base64url(randomBytes(32));
}

loadKeys()
function getDemoUser() {
    return {
        sub: "alice",
        name: "Alice Example",
        email: "alice@example.com"    
    };
}

app.get("/authorize", (req, res) => {
  const {
    response_type,
    client_id,
    redirect_uri,
    scope = "",
    state,
    code_challenge,
    code_challenge_method
  } = req.query;})