import { randomBytes } from "node:crypto";

export function stringParam(value) {
  return typeof value === "string" ? value : "";
}

export function randomId() {
  return randomBytes(32).toString("base64url");
}
