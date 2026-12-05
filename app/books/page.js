import Link from 'next/link';
import { sql } from '@/lib/db';
import { createBook } from '../actions';
import { fmtDate, fmtMoney } from '@/lib/constants';
import { Progress, Empty } from '@/components/ui';

export default async function BooksPage({ searchParams }) {
  const { archived } = await searchParams;
  const showArchived = archived === '1';

  const books = await sql`
    select b.id, b.title, b.author, b.translator, b.category, b.target_date::text as target_date,
           count(t.id) as total,
           count(t.id) filter (where t.status = 'done') as done,
           count(t.id) filter (where t.status <> 'done' and t.due_date < (now() at time zone 'Asia/Dhaka')::date) as overdue,
           coalesce(sum(t.fee), 0)::float8 as fee_total,
           coalesce(sum(t.fee) filter (where t.payment_status = 'due'), 0)::float8 as fee_due,
           (select s.name from tasks t2 join stages s on s.id = t2.stage_id
             where t2.book_id = b.id and t2.status <> 'done' order by s.sort_order limit 1) as current_stage
    from books b left join tasks t on t.book_id = b.id
    where b.archived = ${showArchived}
    group by b.id
    order by b.created_at desc`;

  return (
    <>
      <div className="row spread">
        <h1>{showArchived ? 'আর্কাইভ করা বই' : 'বই'}</h1>
        <Link href={showArchived ? '/books' : '/books?archived=1'}>
          {showArchived ? '← চলমান বই' : 'আর্কাইভ দেখুন'}
        </Link>
      </div>

      {!showArchived && (
        <details className="card">
          <summary><strong>+ নতুন বই যোগ করুন</strong></summary>
          <form action={createBook} style={{ marginTop: '1rem' }}>
            <div className="form-grid">
              <label>বইয়ের নাম *<input name="title" required /></label>
              <label>লেখক<input name="author" /></label>
              <label>অনুবাদক<input name="translator" /></label>
              <label>ধরন / বিষয়<input name="category" placeholder="যেমন: সীরাত, ফিকহ" /></label>
              <label>কাজ শুরুর তারিখ<input type="date" name="start_date" /></label>
              <label>টার্গেট প্রকাশ<input type="date" name="target_date" /></label>
            </div>
            <label>নোট<textarea name="notes" /></label>
            <p className="muted small">
              সংরক্ষণ করলে সব ধাপের কাজ নিজে থেকেই তৈরি হবে। শুরুর তারিখ দিলে প্রতিটি ধাপের সাধারণ সময় ধরে ডেডলাইনও বসে যাবে।
            </p>
            <button className="btn">বই যোগ করুন</button>
          </form>
        </details>
      )}

      <div className="card table-wrap">
        {books.length === 0 ? <Empty>কোনো বই নেই।</Empty> : (
          <table>
            <thead>
              <tr><th>বই</th><th>লেখক / অনুবাদক</th><th>বর্তমান ধাপ</th><th>অগ্রগতি</th><th>মেয়াদোত্তীর্ণ</th><th>টার্গেট</th><th>মোট সম্মানী</th><th>বাকি</th></tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.id}>
                  <td><Link href={`/books/${b.id}`}><strong>{b.title}</strong></Link>{b.category && <div className="muted small">{b.category}</div>}</td>
                  <td>{[b.author, b.translator].filter(Boolean).join(' / ') || '—'}</td>
                  <td>{b.current_stage ?? <span className="badge badge-green">প্রস্তুত</span>}</td>
                  <td><Progress done={Number(b.done)} total={Number(b.total)} /></td>
                  <td>{Number(b.overdue) > 0 ? <span className="badge badge-red">{Number(b.overdue).toLocaleString('bn-BD')}টি</span> : '—'}</td>
                  <td>{fmtDate(b.target_date)}</td>
                  <td>{fmtMoney(b.fee_total)}</td>
                  <td>{fmtMoney(b.fee_due)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
