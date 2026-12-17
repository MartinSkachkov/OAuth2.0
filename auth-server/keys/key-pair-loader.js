import fs from "node:fs/promises";
import { importPKCS8, importSPKI } from "jose";
import { CRYPTO_CONFIG } from "./config/config.js";

export async function loadKeys() {
  try {
    const privateKeyPem = await fs.readFile(CRYPTO_CONFIG.PRIVATE_KEY_PATH, "utf8");
    const publicKeyPem = await fs.readFile(CRYPTO_CONFIG.PUBLIC_KEY_PATH, "utf8");

    const privateKey = await importPKCS8(privateKeyPem, CRYPTO_CONFIG.KEY_ALG);
    const publicKey = await importSPKI(publicKeyPem, CRYPTO_CONFIG.KEY_ALG);

    return {
      privateKey: privateKey,
      publicKey: publicKey,
    };
  } catch (error) {
    console.error("Failed to load keys. Make sure you ran key-pair-generator.js first.");
    throw new Error(`Could not load cryptographic keys: ${error.message}`);
  }
}
