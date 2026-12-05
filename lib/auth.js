export const SESSION_COOKIE = 'wp_session';

// পাসওয়ার্ড ও সিক্রেট থেকে একটি টোকেন বানায়। Edge (middleware) ও Node দুই জায়গাতেই চলে।
export async function sessionToken() {
  const password = process.env.APP_PASSWORD;
  const secret = process.env.AUTH_SECRET || '';
  if (!password) return null;
  const data = new TextEncoder().encode(`${password}:${secret}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
