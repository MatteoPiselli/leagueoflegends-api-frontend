const MIN_SECRET_LENGTH = 32;

/** Secret that encrypts the session cookie. Read on each call, so that `next build` does not need it. */
export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`AUTH_SECRET is missing or shorter than ${MIN_SECRET_LENGTH} characters`);
  }
  return secret;
}
