import Link from 'next/link';
import { sql } from '@/lib/db';
import { createMember } from '../actions';
import { bn, fmtMoney } from '@/lib/constants';
import { Empty } from '@/components/ui';

export default async function TeamPage() {
  const members = await sql`
    select m.id, m.name, m.role, m.phone, m.active,
           count(t.id) filter (where t.status in ('in_progress','review','blocked')) as running,
           count(t.id) filter (where t.status = 'not_started') as pending,
           count(t.id) filter (where t.deadline_state = 'overdue') as overdue,
           count(t.id) filter (where t.status = 'done') as done,
           coalesce(sum(t.fee) filter (where t.payment_status = 'due' and t.status = 'done'), 0) as payable
    from members m
    left join v_tasks t on t.assignee_id = m.id and not t.archived
    group by m.id
    order by m.active desc, m.name`;

  return (
    <>
      <h1>টিম</h1>

      <details className="card">
        <summary><strong>+ নতুন সদস্য যোগ করুন</strong></summary>
        <form action={createMember} style={{ marginTop: '1rem' }}>
          <div className="form-grid">
            <label>নাম *<input name="name" required /></label>
            <label>দায়িত্ব<input name="role" placeholder="যেমন: অনুবাদক, প্রুফ রিডার" /></label>
            <label>মোবাইল<input name="phone" /></label>
          </div>
          <button className="btn">যোগ করুন</button>
        </form>
      </details>

      <div className="card table-wrap">
        {members.length === 0 ? <Empty>এখনো কোনো সদস্য নেই।</Empty> : (
          <table>
            <thead>
              <tr><th>নাম</th><th>দায়িত্ব</th><th>মোবাইল</th><th>চলমান</th><th>অপেক্ষমাণ</th><th>মেয়াদোত্তীর্ণ</th><th>সম্পন্ন</th><th>পরিশোধযোগ্য সম্মানী</th></tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} style={m.active ? undefined : { opacity: 0.5 }}>
                  <td><Link href={`/team/${m.id}`}><strong>{m.name}</strong></Link>{!m.active && <span className="muted small"> (নিষ্ক্রিয়)</span>}</td>
                  <td>{m.role ?? '—'}</td>
                  <td>{m.phone ? <a href={`tel:${m.phone}`}>{m.phone}</a> : '—'}</td>
                  <td>{bn(m.running)}</td>
                  <td>{bn(m.pending)}</td>
                  <td>{Number(m.overdue) > 0 ? <span className="badge badge-red">{bn(m.overdue)}</span> : bn(0)}</td>
                  <td>{bn(m.done)}</td>
                  <td>{fmtMoney(m.payable)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
