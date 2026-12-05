import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { updateBook, updateTask, setBookArchived, addMissingStages } from '../../actions';
import { STATUS, PAYMENT, bn, fmtMoney } from '@/lib/constants';
import { DeadlineBadge, Progress } from '@/components/ui';

export default async function BookPage({ params }) {
  const { id } = await params;
  const bookId = parseInt(id, 10);
  if (!Number.isFinite(bookId)) notFound();

  const [[book], tasks, members, activity, [missing]] = await Promise.all([
    sql`select id, title, author, translator, category, notes, archived, target_date::text as target_date
        from books where id = ${bookId}`,
    sql`select * from v_tasks where book_id = ${bookId} order by sort_order, stage_id`,
    sql`select id, name, role, active from members order by active desc, name`,
    sql`select message, to_char(created_at at time zone 'Asia/Dhaka', 'DD/MM/YY HH24:MI') as at
        from activity where book_id = ${bookId} order by created_at desc limit 30`,
    sql`select count(*) as n from stages s
        where s.active and not exists (select 1 from tasks t where t.book_id = ${bookId} and t.stage_id = s.id)`,
  ]);
  if (!book) notFound();

  const done = tasks.filter((t) => t.status === 'done').length;
  const feeTotal = tasks.reduce((s, t) => s + (t.fee || 0), 0);
  const feeDue = tasks.filter((t) => t.payment_status === 'due').reduce((s, t) => s + (t.fee || 0), 0);

  return (
    <>
      <div className="row spread">
        <div>
          <Link href="/books" className="small">← সব বই</Link>
          <h1 style={{ marginTop: '.3rem' }}>{book.title} {book.archived && <span className="badge badge-gray">আর্কাইভ</span>}</h1>
        </div>
        <div className="row" style={{ minWidth: 260 }}>
          <Progress done={done} total={tasks.length} />
          <span className="muted small">{bn(done)}/{bn(tasks.length)} ধাপ · সম্মানী {fmtMoney(feeTotal)} (বাকি {fmtMoney(feeDue)})</span>
        </div>
      </div>

      <div className="card">
        <h2>ধাপভিত্তিক কাজ</h2>
        <p className="muted small">যেকোনো সারিতে পরিবর্তন করে সেই সারির “সংরক্ষণ” চাপুন। “সম্পন্ন” করলে শেষের তারিখ আজকের তারিখে বসে যাবে।</p>
        <div className="table-wrap">
          <table className="task-table">
            <thead>
              <tr>
                <th>ধাপ</th><th>দায়িত্বপ্রাপ্ত</th><th>অবস্থা</th><th>শুরু</th><th>ডেডলাইন</th><th>শেষ</th>
                <th>সময়সীমা</th><th>সম্মানী (৳)</th><th>পেমেন্ট</th><th>মন্তব্য</th><th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const f = `task-${t.id}`;
                return (
                  <tr key={`${t.id}-${t.updated_at}`}>
                    <td><strong>{t.stage_name}</strong></td>
                    <td>
                      <select name="assignee_id" form={f} defaultValue={t.assignee_id ?? ''}>
                        <option value="">— নির্বাচন —</option>
                        {members.filter((m) => m.active || m.id === t.assignee_id).map((m) => (
                          <option key={m.id} value={m.id}>{m.name}{m.role ? ` (${m.role})` : ''}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select name="status" form={f} defaultValue={t.status}>
                        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </td>
                    <td className="w-date"><input type="date" name="start_date" form={f} defaultValue={t.start_date ?? ''} /></td>
                    <td className="w-date"><input type="date" name="due_date" form={f} defaultValue={t.due_date ?? ''} /></td>
                    <td className="w-date"><input type="date" name="done_date" form={f} defaultValue={t.done_date ?? ''} /></td>
                    <td><DeadlineBadge value={t.deadline_state} /></td>
                    <td className="w-fee"><input type="number" min="0" step="1" name="fee" form={f} defaultValue={t.fee ?? ''} /></td>
                    <td>
                      <select name="payment_status" form={f} defaultValue={t.payment_status}>
                        {Object.entries(PAYMENT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </td>
                    <td className="w-note"><input name="notes" form={f} defaultValue={t.notes ?? ''} /></td>
                    <td>
                      <form id={f} action={updateTask}>
                        <input type="hidden" name="id" value={t.id} />
                        <button className="btn btn-sm">সংরক্ষণ</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {Number(missing.n) > 0 && (
          <form action={addMissingStages} style={{ marginTop: '.75rem' }}>
            <input type="hidden" name="book_id" value={book.id} />
            <button className="btn btn-ghost btn-sm">নতুন যোগ করা {bn(missing.n)}টি ধাপ এই বইয়ে যুক্ত করুন</button>
          </form>
        )}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>বইয়ের তথ্য</h2>
          <form action={updateBook}>
            <input type="hidden" name="id" value={book.id} />
            <div className="form-grid">
              <label>বইয়ের নাম<input name="title" defaultValue={book.title} required /></label>
              <label>লেখক<input name="author" defaultValue={book.author ?? ''} /></label>
              <label>অনুবাদক<input name="translator" defaultValue={book.translator ?? ''} /></label>
              <label>ধরন / বিষয়<input name="category" defaultValue={book.category ?? ''} /></label>
              <label>টার্গেট প্রকাশ<input type="date" name="target_date" defaultValue={book.target_date ?? ''} /></label>
            </div>
            <label>নোট<textarea name="notes" defaultValue={book.notes ?? ''} /></label>
            <div className="row" style={{ marginTop: '.75rem' }}>
              <button className="btn">তথ্য সংরক্ষণ</button>
            </div>
          </form>
          <form action={setBookArchived} style={{ marginTop: '1rem' }}>
            <input type="hidden" name="id" value={book.id} />
            <input type="hidden" name="archived" value={book.archived ? 'false' : 'true'} />
            <button className="btn btn-danger btn-sm">{book.archived ? 'আর্কাইভ থেকে ফেরত আনুন' : 'আর্কাইভ করুন (প্রকাশিত / বাতিল)'}</button>
          </form>
        </div>

        <div className="card">
          <h2>এই বইয়ের ইতিহাস</h2>
          {activity.length === 0 ? <p className="empty">এখনো কোনো পরিবর্তন নেই।</p> : (
            <ul className="activity">
              {activity.map((a, i) => <li key={i}><span className="muted small">{bn(a.at)}</span> — {a.message}</li>)}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
