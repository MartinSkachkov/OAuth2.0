import fs from "node:fs/promises";
import path from "node:path";
import { exportPKCS8, exportSPKI, generateKeyPair } from "jose";
import { CRYPTO_CONFIG } from "./config/config.js";

async function generateKeys() {
    try {
        const { privateKey, publicKey } = await generateKeyPair(CRYPTO_CONFIG.KEY_ALG, {
            extractable: true,
        });

        const PRIVATE_KEY_PEM = await exportPKCS8(privateKey);
        const PUBLIC_KEY_PEM = await exportSPKI(publicKey);

        await fs.mkdir(path.dirname(CRYPTO_CONFIG.PRIVATE_KEY_PATH), { recursive: true });
        await fs.mkdir(path.dirname(CRYPTO_CONFIG.PUBLIC_KEY_PATH), { recursive: true });

        await fs.writeFile(CRYPTO_CONFIG.PRIVATE_KEY_PATH, PRIVATE_KEY_PEM, "utf8");
        await fs.writeFile(CRYPTO_CONFIG.PUBLIC_KEY_PATH, PUBLIC_KEY_PEM, "utf8");        
    
        console.log("Wrote private.pem and public.pem");
    } catch (error) {
        console.error("Failed to generate or save keys.");
        throw new Error(`Key generation failed: ${error.message}`);
    }
}

await generateKeys()