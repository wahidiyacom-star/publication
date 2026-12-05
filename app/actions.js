'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { sql } from '@/lib/db';
import { SESSION_COOKIE, sessionToken } from '@/lib/auth';
import { STATUS, PAYMENT, todayDhaka } from '@/lib/constants';

// ---------- সহায়ক ----------
const str = (fd, k) => {
  const v = (fd.get(k) ?? '').toString().trim();
  return v === '' ? null : v;
};
const int = (fd, k) => {
  const v = str(fd, k);
  return v === null ? null : parseInt(v, 10);
};
const num = (fd, k) => {
  const v = str(fd, k);
  return v === null ? null : Number(v.replace(/,/g, ''));
};
const refresh = () => revalidatePath('/', 'layout');

// ---------- লগইন ----------
export async function login(formData) {
  const password = str(formData, 'password');
  if (!process.env.APP_PASSWORD || password !== process.env.APP_PASSWORD) {
    redirect('/login?error=1');
  }
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect('/');
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect('/login');
}

// ---------- বই ----------
export async function createBook(formData) {
  const title = str(formData, 'title');
  if (!title) return;
  const start = str(formData, 'start_date');

  const [book] = await sql`
    insert into books (title, author, translator, category, target_date, notes)
    values (${title}, ${str(formData, 'author')}, ${str(formData, 'translator')},
            ${str(formData, 'category')}, ${str(formData, 'target_date')}, ${str(formData, 'notes')})
    returning id`;

  // সব সক্রিয় ধাপের জন্য কাজ তৈরি; শুরুর তারিখ দিলে ধাপের সাধারণ সময় ধরে ডেডলাইন বসে যাবে
  await sql`
    insert into tasks (book_id, stage_id, due_date)
    select ${book.id}, id,
           case when ${start}::date is null then null
                else ${start}::date + (sum(coalesce(default_days, 0)) over (order by sort_order, id))::int
           end
    from stages where active`;

  await sql`insert into activity (book_id, message) values (${book.id}, ${'নতুন বই যোগ হয়েছে: ' + title})`;
  refresh();
  redirect(`/books/${book.id}`);
}

export async function updateBook(formData) {
  const id = int(formData, 'id');
  await sql`
    update books set
      title = coalesce(${str(formData, 'title')}, title),
      author = ${str(formData, 'author')},
      translator = ${str(formData, 'translator')},
      category = ${str(formData, 'category')},
      target_date = ${str(formData, 'target_date')},
      notes = ${str(formData, 'notes')}
    where id = ${id}`;
  refresh();
}

export async function setBookArchived(formData) {
  const id = int(formData, 'id');
  const archived = str(formData, 'archived') === 'true';
  await sql`update books set archived = ${archived} where id = ${id}`;
  refresh();
  redirect(archived ? '/books' : `/books/${id}`);
}

// ---------- কাজ (ধাপ) ----------
export async function updateTask(formData) {
  const id = int(formData, 'id');
  const [old] = await sql`
    select t.*, s.name as stage_name, m.name as assignee_name
    from tasks t join stages s on s.id = t.stage_id left join members m on m.id = t.assignee_id
    where t.id = ${id}`;
  if (!old) return;

  const status = STATUS[str(formData, 'status')] ? str(formData, 'status') : old.status;
  const payment = PAYMENT[str(formData, 'payment_status')] ? str(formData, 'payment_status') : old.payment_status;
  const assignee = int(formData, 'assignee_id');
  let doneDate = str(formData, 'done_date');
  if (status === 'done' && !doneDate) doneDate = todayDhaka();
  if (status !== 'done') doneDate = null;
  let startDate = str(formData, 'start_date');
  if (status === 'in_progress' && !startDate) startDate = todayDhaka();

  await sql`
    update tasks set
      assignee_id = ${assignee},
      status = ${status},
      start_date = ${startDate},
      due_date = ${str(formData, 'due_date')},
      done_date = ${doneDate},
      fee = ${num(formData, 'fee')},
      payment_status = ${payment},
      notes = ${str(formData, 'notes')},
      updated_at = now()
    where id = ${id}`;

  // পরিবর্তনের ইতিহাস
  const changes = [];
  if (old.status !== status) changes.push(`অবস্থা: ${STATUS[old.status].label} → ${STATUS[status].label}`);
  if ((old.assignee_id ?? null) !== assignee) {
    const [m] = assignee ? await sql`select name from members where id = ${assignee}` : [null];
    changes.push(`দায়িত্ব: ${old.assignee_name ?? 'কেউ না'} → ${m?.name ?? 'কেউ না'}`);
  }
  if (old.payment_status !== payment) changes.push(`পেমেন্ট: ${PAYMENT[payment].label}`);
  if (changes.length) {
    await sql`insert into activity (book_id, task_id, message)
              values (${old.book_id}, ${id}, ${old.stage_name + ' — ' + changes.join(', ')})`;
  }
  refresh();
}

export async function markMemberPaid(formData) {
  const id = int(formData, 'member_id');
  const rows = await sql`
    update tasks set payment_status = 'paid', updated_at = now()
    where assignee_id = ${id} and payment_status = 'due' and status = 'done'
    returning id, book_id`;
  if (rows.length) {
    const [m] = await sql`select name from members where id = ${id}`;
    await sql`insert into activity (message) values (${`${m.name}-এর ${rows.length}টি সম্পন্ন কাজের সম্মানী পরিশোধিত`})`;
  }
  refresh();
}

// ---------- টিম ----------
export async function createMember(formData) {
  const name = str(formData, 'name');
  if (!name) return;
  await sql`insert into members (name, role, phone)
            values (${name}, ${str(formData, 'role')}, ${str(formData, 'phone')})`;
  refresh();
}

export async function updateMember(formData) {
  const id = int(formData, 'id');
  await sql`
    update members set
      name = coalesce(${str(formData, 'name')}, name),
      role = ${str(formData, 'role')},
      phone = ${str(formData, 'phone')},
      active = ${str(formData, 'active') === 'on'}
    where id = ${id}`;
  refresh();
}

// ---------- ধাপ ----------
export async function createStage(formData) {
  const name = str(formData, 'name');
  if (!name) return;
  await sql`insert into stages (name, description, sort_order, default_days)
            values (${name}, ${str(formData, 'description')},
                    ${int(formData, 'sort_order') ?? 99}, ${int(formData, 'default_days')})`;
  refresh();
}

export async function updateStage(formData) {
  const id = int(formData, 'id');
  await sql`
    update stages set
      name = coalesce(${str(formData, 'name')}, name),
      description = ${str(formData, 'description')},
      sort_order = coalesce(${int(formData, 'sort_order')}, sort_order),
      default_days = ${int(formData, 'default_days')},
      active = ${str(formData, 'active') === 'on'}
    where id = ${id}`;
  refresh();
}

// কোনো বইয়ে পরে যোগ করা ধাপ বসানো
export async function addMissingStages(formData) {
  const bookId = int(formData, 'book_id');
  await sql`
    insert into tasks (book_id, stage_id)
    select ${bookId}, s.id from stages s
    where s.active and not exists (select 1 from tasks t where t.book_id = ${bookId} and t.stage_id = s.id)`;
  refresh();
}
