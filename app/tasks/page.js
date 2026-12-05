import Link from 'next/link';
import { sql } from '@/lib/db';
import { STATUS, DEADLINE, bn, fmtDate, fmtMoney } from '@/lib/constants';
import { StatusBadge, DeadlineBadge, PaymentBadge, Empty } from '@/components/ui';

export default async function TasksPage({ searchParams }) {
  const sp = await searchParams;
  const member = sp.member ? parseInt(sp.member, 10) : null;
  const status = STATUS[sp.status] ? sp.status : null;
  const deadline = DEADLINE[sp.deadline] !== undefined && sp.deadline ? sp.deadline : null;
  const showDone = sp.done === '1';
  const unassigned = sp.member === 'none';

  const [tasks, members] = await Promise.all([
    sql`
      select * from v_tasks
      where not archived
        and (${unassigned}::boolean = false or assignee_id is null)
        and (${unassigned ? null : member}::int is null or assignee_id = ${unassigned ? null : member}::int)
        and (${status}::text is null or status = ${status})
        and (${deadline}::text is null or deadline_state = ${deadline})
        and (${showDone}::boolean or status <> 'done')
      order by due_date nulls last, book_title, sort_order
      limit 500`,
    sql`select id, name from members where active order by name`,
  ]);

  return (
    <>
      <h1>সব কাজ</h1>
      <form className="card row" method="get">
        <label>দায়িত্বপ্রাপ্ত
          <select name="member" defaultValue={sp.member ?? ''}>
            <option value="">সবাই</option>
            <option value="none">নির্ধারিত নয়</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label>অবস্থা
          <select name="status" defaultValue={status ?? ''}>
            <option value="">সব</option>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label>সময়সীমা
          <select name="deadline" defaultValue={deadline ?? ''}>
            <option value="">সব</option>
            {Object.entries(DEADLINE).filter(([, v]) => v).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label className="row" style={{ flexDirection: 'row', alignItems: 'center' }}>
          <input type="checkbox" name="done" value="1" defaultChecked={showDone} /> সম্পন্নগুলোও দেখাও
        </label>
        <button className="btn">ফিল্টার</button>
        <Link href="/tasks" className="small">রিসেট</Link>
      </form>

      <div className="card table-wrap">
        <p className="muted small">{bn(tasks.length)}টি কাজ</p>
        {tasks.length === 0 ? <Empty>এই ফিল্টারে কোনো কাজ নেই।</Empty> : (
          <table>
            <thead>
              <tr><th>বই</th><th>ধাপ</th><th>দায়িত্বপ্রাপ্ত</th><th>অবস্থা</th><th>ডেডলাইন</th><th>সময়সীমা</th><th>সম্মানী</th><th>পেমেন্ট</th><th>মন্তব্য</th></tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/books/${t.book_id}`}>{t.book_title}</Link></td>
                  <td>{t.stage_name}</td>
                  <td>{t.assignee_name ? <Link href={`/team/${t.assignee_id}`}>{t.assignee_name}</Link> : <span className="muted">—</span>}</td>
                  <td><StatusBadge value={t.status} /></td>
                  <td>{fmtDate(t.due_date)}</td>
                  <td><DeadlineBadge value={t.deadline_state} /></td>
                  <td>{fmtMoney(t.fee)}</td>
                  <td><PaymentBadge value={t.payment_status} /></td>
                  <td className="small">{t.notes ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
