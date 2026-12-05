import { Hind_Siliguri } from 'next/font/google';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { logout } from './actions';
import { SESSION_COOKIE } from '@/lib/auth';
import './globals.css';

export const dynamic = 'force-dynamic';

const font = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['400', '500', '600', '700'] });

export const metadata = {
  title: 'ওয়াহিদিয়া প্রকাশনা — প্রোডাকশন ট্র্যাকার',
  description: 'বই প্রোডাকশনের প্রতিটি ধাপ, দায়িত্ব ও সম্মানীর হিসাব',
};

const links = [
  ['/', 'ড্যাশবোর্ড'],
  ['/books', 'বই'],
  ['/tasks', 'কাজ'],
  ['/team', 'টিম'],
  ['/stages', 'ধাপ'],
];

export default async function RootLayout({ children }) {
  const loggedIn = (await cookies()).has(SESSION_COOKIE);
  return (
    <html lang="bn">
      <body className={font.className}>
        {loggedIn && (
          <header className="topbar">
            <div className="brand">ওয়াহিদিয়া প্রকাশনা</div>
            <nav>
              {links.map(([href, label]) => (
                <Link key={href} href={href}>{label}</Link>
              ))}
            </nav>
            <form action={logout}>
              <button className="btn btn-ghost">লগআউট</button>
            </form>
          </header>
        )}
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
