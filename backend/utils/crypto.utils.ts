import crypto from 'node:crypto';

/**
 * Converts a raw government identity string into an anonymous, deterministic 
 * 64-character hash signature to guarantee complete data privacy.
 * 
 * @param rawId - The input identity payload string from the client request
 * @returns A secure hex-encoded SHA-256 hash string
 */
export function anonymizeIdentity(rawId: string): string {
  // 1. Sanitize the incoming string (strip whitespaces, dashes, or formatting errors)
  const cleanId = rawId.replace(/[\s-]/g, '');

  // 2. Pull the secret cryptographic salt/pepper layer from environment variables
  const pepper = process.env.IDENTITY_SECRET_PEPPER;
  
  if (!pepper) {
    throw new Error('Critical Security Error: IDENTITY_SECRET_PEPPER is missing from the server environment config.');
  }

  // 3. Generate a deterministic SHA-256 signature combining the token and pepper
  return crypto
    .createHmac('sha256', pepper)
    .update(cleanId)
    .digest('hex');
}