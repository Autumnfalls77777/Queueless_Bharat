import crypto from 'node:crypto';

/**
 * Converts a raw government identity string into an anonymous, deterministic 
 * 64-character hash signature to guarantee complete data privacy.
 * 
 * @param rawId - The input identity payload string from the client request
 * @returns A secure hex-encoded SHA-256 hash string
 */
export function anonymizeIdentity(rawId: string): string {
    const cleanId = rawId.replace(/[\s-]/g, '');
    const pepper = process.env.IDENTITY_SECRET_PEPPER;

    if (!pepper) {
        throw new Error('Critical Security Error: IDENTITY_SECRET_PEPPER is missing from the server environment config.');
    }

    return crypto
        .createHmac('sha256', pepper)
        .update(cleanId)
        .digest('hex');
}
