import Link from 'next/link';
import { sql } from '@/lib/db';
import { bn, fmtDate, fmtMoney } from '@/lib/constants';
import { Stat, StatusBadge, DeadlineBadge, Progress, Empty } from '@/components/ui';

export default async function Dashboard() {
  const [[stats], [bookCount], urgent, books, activity] = await Promise.all([
    sql`
      select
        count(*) filter (where status in ('in_progress','review','blocked')) as running,
        count(*) filter (where status = 'blocked')                            as blocked,
        count(*) filter (where deadline_state = 'overdue')                    as overdue,
        count(*) filter (where deadline_state = 'soon')                       as soon,
        coalesce(sum(fee) filter (where payment_status = 'due' and status = 'done'), 0) as payable
      from v_tasks where not archived`,
    sql`select count(*) as n from books where not archived`,
    sql`
      select * from v_tasks
      where not archived and (deadline_state in ('overdue','soon') or status = 'blocked')
      order by due_date nulls last, sort_order
      limit 30`,
    sql`
      select b.id, b.title, b.target_date::text as target_date,
             count(t.id) as total,
             count(t.id) filter (where t.status = 'done') as done,
             (select s.name from tasks t2 join stages s on s.id = t2.stage_id
               where t2.book_id = b.id and t2.status <> 'done'
               order by s.sort_order limit 1) as current_stage
      from books b left join tasks t on t.book_id = b.id
      where not b.archived
      group by b.id
      order by b.created_at desc`,
    sql`select message, to_char(created_at at time zone 'Asia/Dhaka', 'DD/MM HH24:MI') as at
        from activity order by created_at desc limit 12`,
  ]);

  return (
    <>
      <h1>ড্যাশবোর্ড</h1>
      <div className="stats">
        <Stat label="চলমান বই" value={bn(bookCount.n)} />
        <Stat label="চলমান কাজ" value={bn(stats.running)} />
        <Stat label="মেয়াদোত্তীর্ণ কাজ" value={bn(stats.overdue)} tone="red" />
        <Stat label="৩ দিনের মধ্যে ডেডলাইন" value={bn(stats.soon)} tone="yellow" />
        <Stat label="আটকে থাকা কাজ" value={bn(stats.blocked)} tone="red" />
        <Stat label="পরিশোধযোগ্য সম্মানী" value={fmtMoney(stats.payable)} tone="orange" />
      </div>

      <div className="card">
        <h2>জরুরি মনোযোগ দরকার</h2>
        {urgent.length === 0 ? (
          <Empty>এই মুহূর্তে কোনো মেয়াদোত্তীর্ণ বা আটকে থাকা কাজ নেই।</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>বই</th><th>ধাপ</th><th>দায়িত্বপ্রাপ্ত</th><th>অবস্থা</th><th>ডেডলাইন</th><th>সময়সীমা</th></tr>
              </thead>
              <tbody>
                {urgent.map((t) => (
                  <tr key={t.id}>
                    <td><Link href={`/books/${t.book_id}`}>{t.book_title}</Link></td>
                    <td>{t.stage_name}</td>
                    <td>{t.assignee_name ? <Link href={`/team/${t.assignee_id}`}>{t.assignee_name}</Link> : <span className="muted">নির্ধারিত নয়</span>}</td>
                    <td><StatusBadge value={t.status} /></td>
                    <td>{fmtDate(t.due_date)}</td>
                    <td><DeadlineBadge value={t.deadline_state} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="row spread"><h2>বইয়ের অগ্রগতি</h2><Link href="/books">সব বই →</Link></div>
          {books.length === 0 ? (
            <Empty>এখনো কোনো বই যোগ করা হয়নি। <Link href="/books">নতুন বই যোগ করুন</Link></Empty>
          ) : (
            <table>
              <thead><tr><th>বই</th><th>বর্তমান ধাপ</th><th>অগ্রগতি</th><th>টার্গেট</th></tr></thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.id}>
                    <td><Link href={`/books/${b.id}`}>{b.title}</Link></td>
                    <td>{b.current_stage ?? <span className="badge badge-green">প্রস্তুত</span>}</td>
                    <td><Progress done={Number(b.done)} total={Number(b.total)} /></td>
                    <td>{fmtDate(b.target_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2>সাম্প্রতিক কার্যক্রম</h2>
          {activity.length === 0 ? <Empty>এখনো কিছু হয়নি।</Empty> : (
            <ul className="activity">
              {activity.map((a, i) => (
                <li key={i}><span className="muted small">{bn(a.at)}</span> — {a.message}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
