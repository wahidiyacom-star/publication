import { sql } from '@/lib/db';
import { createStage, updateStage } from '../actions';

export default async function StagesPage() {
  const stages = await sql`select * from stages order by sort_order, id`;

  return (
    <>
      <h1>প্রোডাকশনের ধাপসমূহ</h1>
      <p className="muted">
        নতুন বই যোগ করলে এখানকার সক্রিয় ধাপগুলো ক্রম অনুযায়ী তৈরি হয়। “সাধারণ সময়” থেকে ডেডলাইন হিসাব হয়।
        কোনো ধাপ বাদ দিতে চাইলে মুছে না দিয়ে নিষ্ক্রিয় করুন।
      </p>

      <div className="card table-wrap">
        <table className="task-table">
          <thead><tr><th>ক্রম</th><th>ধাপ</th><th>বিবরণ</th><th>সাধারণ সময় (দিন)</th><th>সক্রিয়</th><th></th></tr></thead>
          <tbody>
            {stages.map((s) => {
              const f = `stage-${s.id}`;
              return (
                <tr key={`${s.id}-${s.sort_order}-${s.name}-${s.active}`}>
                  <td style={{ width: 70 }}><input type="number" name="sort_order" form={f} defaultValue={s.sort_order} /></td>
                  <td><input name="name" form={f} defaultValue={s.name} required /></td>
                  <td className="w-note"><input name="description" form={f} defaultValue={s.description ?? ''} /></td>
                  <td style={{ width: 120 }}><input type="number" min="0" name="default_days" form={f} defaultValue={s.default_days ?? ''} /></td>
                  <td><input type="checkbox" name="active" form={f} defaultChecked={s.active} style={{ width: 'auto' }} /></td>
                  <td>
                    <form id={f} action={updateStage}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="btn btn-sm">সংরক্ষণ</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>নতুন ধাপ যোগ করুন</h2>
        <form action={createStage}>
          <div className="form-grid">
            <label>ধাপের নাম *<input name="name" required /></label>
            <label>বিবরণ<input name="description" /></label>
            <label>ক্রম<input type="number" name="sort_order" /></label>
            <label>সাধারণ সময় (দিন)<input type="number" min="0" name="default_days" /></label>
          </div>
          <button className="btn">যোগ করুন</button>
        </form>
      </div>
    </>
  );
}
