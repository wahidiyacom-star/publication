import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { updateMember, markMemberPaid } from '../../actions';
import { bn, fmtDate, fmtMoney } from '@/lib/constants';
import { StatusBadge, DeadlineBadge, PaymentBadge, Stat, Empty } from '@/components/ui';

export default async function MemberPage({ params }) {
  const { id } = await params;
  const memberId = parseInt(id, 10);
  if (!Number.isFinite(memberId)) notFound();

  const [[member], tasks] = await Promise.all([
    sql`select id, name, role, phone, active from members where id = ${memberId}`,
    sql`select * from v_tasks where assignee_id = ${memberId} and not archived
        order by (status = 'done'), due_date nulls last, book_title`,
  ]);
  if (!member) notFound();

  const open = tasks.filter((t) => t.status !== 'done');
  const done = tasks.filter((t) => t.status === 'done');
  const payable = done.filter((t) => t.payment_status === 'due').reduce((s, t) => s + (t.fee || 0), 0);
  const paid = tasks.filter((t) => t.payment_status === 'paid').reduce((s, t) => s + (t.fee || 0), 0);
  const overdue = open.filter((t) => t.deadline_state === 'overdue').length;

  const Rows = ({ list }) => (
    <table>
      <thead><tr><th>বই</th><th>ধাপ</th><th>অবস্থা</th><th>ডেডলাইন</th><th>সময়সীমা</th><th>সম্মানী</th><th>পেমেন্ট</th></tr></thead>
      <tbody>
        {list.map((t) => (
          <tr key={t.id}>
            <td><Link href={`/books/${t.book_id}`}>{t.book_title}</Link></td>
            <td>{t.stage_name}</td>
            <td><StatusBadge value={t.status} /></td>
            <td>{fmtDate(t.due_date)}</td>
            <td><DeadlineBadge value={t.deadline_state} /></td>
            <td>{fmtMoney(t.fee)}</td>
            <td><PaymentBadge value={t.payment_status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <>
      <Link href="/team" className="small">← টিম</Link>
      <h1 style={{ marginTop: '.3rem' }}>{member.name} {member.role && <span className="muted">· {member.role}</span>}</h1>

      <div className="stats">
        <Stat label="হাতে থাকা কাজ" value={bn(open.length)} />
        <Stat label="মেয়াদোত্তীর্ণ" value={bn(overdue)} tone="red" />
        <Stat label="সম্পন্ন কাজ" value={bn(done.length)} />
        <Stat label="পরিশোধযোগ্য সম্মানী" value={fmtMoney(payable)} tone="orange" />
        <Stat label="মোট পরিশোধিত" value={fmtMoney(paid)} />
      </div>

      <div className="card table-wrap">
        <h2>হাতে থাকা কাজ</h2>
        {open.length === 0 ? <Empty>কোনো চলমান কাজ নেই।</Empty> : <Rows list={open} />}
      </div>

      <div className="card table-wrap">
        <div className="row spread">
          <h2>সম্পন্ন কাজ</h2>
          {payable > 0 && (
            <form action={markMemberPaid}>
              <input type="hidden" name="member_id" value={member.id} />
              <button className="btn btn-sm">সম্পন্ন কাজের {fmtMoney(payable)} পরিশোধিত হিসেবে চিহ্নিত করুন</button>
            </form>
          )}
        </div>
        {done.length === 0 ? <Empty>এখনো কোনো কাজ সম্পন্ন হয়নি।</Empty> : <Rows list={done} />}
      </div>

      <div className="card">
        <h2>সদস্যের তথ্য</h2>
        <form action={updateMember}>
          <input type="hidden" name="id" value={member.id} />
          <div className="form-grid">
            <label>নাম<input name="name" defaultValue={member.name} required /></label>
            <label>দায়িত্ব<input name="role" defaultValue={member.role ?? ''} /></label>
            <label>মোবাইল<input name="phone" defaultValue={member.phone ?? ''} /></label>
            <label className="row" style={{ flexDirection: 'row', alignItems: 'center' }}>
              <input type="checkbox" name="active" defaultChecked={member.active} /> সক্রিয় সদস্য
            </label>
          </div>
          <button className="btn">সংরক্ষণ</button>
        </form>
      </div>
    </>
  );
}
