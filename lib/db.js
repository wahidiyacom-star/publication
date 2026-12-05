import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL সেট করা নেই — .env.local বা Vercel-এর Environment Variables দেখুন।');
}

// Neon-এর HTTP ড্রাইভার: প্রতিটি কোয়েরি আলাদা HTTP রিকোয়েস্ট, Vercel-এর জন্য উপযুক্ত
export const sql = neon(process.env.DATABASE_URL || 'postgresql://invalid');
