import { fileURLToPath } from "node:url";

const KEY_ALG = "RS256";
const PRIVATE_KEY_PATH = fileURLToPath(
  new URL("../generated-keys/private.pem", import.meta.url),
);
const PUBLIC_KEY_PATH = fileURLToPath(
  new URL("../generated-keys/public.pem", import.meta.url),
);

export const CRYPTO_CONFIG = {
  KEY_ALG,
  PRIVATE_KEY_PATH,
  PUBLIC_KEY_PATH,
};