export const authorizationRequests = new Map();
export const authorizationCodes = new Map();

export function cleanExpiredEntries() {
  const now = Date.now();
  for (const [id, entry] of authorizationRequests) {
    if (entry.expiresAt <= now) authorizationRequests.delete(id);
  }
  for (const [code, entry] of authorizationCodes) {
    if (entry.expiresAt <= now) authorizationCodes.delete(code);
  }
}
