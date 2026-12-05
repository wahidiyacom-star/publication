import { NextResponse } from 'next/server';
import { SESSION_COOKIE, sessionToken } from './lib/auth';

export async function middleware(req) {
  if (req.nextUrl.pathname.startsWith('/login')) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const expected = await sessionToken();
  if (!expected || token !== expected) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
