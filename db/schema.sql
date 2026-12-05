-- ওয়াহিদিয়া প্রকাশনা — বই প্রোডাকশন ট্র্যাকার
-- Neon-এর SQL Editor-এ পুরো ফাইলটি একবার রান করুন।

create table if not exists members (
  id          serial primary key,
  name        text not null,
  role        text,
  phone       text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists stages (
  id            serial primary key,
  name          text not null,
  description   text,
  sort_order    int  not null default 0,
  default_days  int,
  active        boolean not null default true
);

create table if not exists books (
  id           serial primary key,
  title        text not null,
  author       text,
  translator   text,
  category     text,
  target_date  date,
  notes        text,
  archived     boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists tasks (
  id              serial primary key,
  book_id         int not null references books(id) on delete cascade,
  stage_id        int not null references stages(id),
  assignee_id     int references members(id) on delete set null,
  status          text not null default 'not_started'
                  check (status in ('not_started','in_progress','review','blocked','done')),
  start_date      date,
  due_date        date,
  done_date       date,
  fee             numeric(12,2),
  payment_status  text not null default 'na'
                  check (payment_status in ('na','due','paid')),
  notes           text,
  updated_at      timestamptz not null default now(),
  unique (book_id, stage_id)
);

create index if not exists tasks_assignee_idx on tasks(assignee_id);
create index if not exists tasks_due_idx on tasks(due_date);

create table if not exists activity (
  id          serial primary key,
  book_id     int references books(id) on delete cascade,
  task_id     int references tasks(id) on delete cascade,
  message     text not null,
  created_at  timestamptz not null default now()
);

-- সব কাজের এক জায়গায় দেখা (ঢাকার সময় অনুযায়ী ডেডলাইন হিসাব)
create or replace view v_tasks as
select
  t.id, t.book_id, t.stage_id, t.assignee_id, t.status,
  t.start_date::text as start_date,
  t.due_date::text   as due_date,
  t.done_date::text  as done_date,
  t.fee::float8      as fee,
  t.payment_status, t.notes, t.updated_at::text as updated_at,
  b.title as book_title, b.archived,
  s.name  as stage_name, s.sort_order,
  m.name  as assignee_name,
  case
    when t.status = 'done' then
      case when t.due_date is not null and t.done_date > t.due_date then 'late_done' else 'done' end
    when t.due_date is null then 'none'
    when t.due_date <  (now() at time zone 'Asia/Dhaka')::date     then 'overdue'
    when t.due_date <= (now() at time zone 'Asia/Dhaka')::date + 3 then 'soon'
    else 'ok'
  end as deadline_state
from tasks t
join books  b on b.id = t.book_id
join stages s on s.id = t.stage_id
left join members m on m.id = t.assignee_id;

-- ডিফল্ট ধাপসমূহ (পরে "ধাপ" পাতা থেকে বদলানো যাবে)
insert into stages (name, description, sort_order, default_days)
select * from (values
  ('পাণ্ডুলিপি গ্রহণ',          'লেখকের কাছ থেকে পাণ্ডুলিপি নেওয়া, চুক্তি ও প্রাথমিক মূল্যায়ন', 1, 7),
  ('অনুবাদ',                    'মূল ভাষা থেকে বাংলায় অনুবাদ (মৌলিক বইয়ে প্রযোজ্য নয়)',        2, 60),
  ('ভাষা সম্পাদনা',              'ভাষা, বানান ও বাক্যগঠন ঠিক করা',                                3, 20),
  ('শারঈ সম্পাদনা',              'আলেম দ্বারা তথ্য, রেফারেন্স ও মাসআলা যাচাই',                    4, 15),
  ('কম্পোজ',                    'টাইপ ও প্রাথমিক বিন্যাস',                                       5, 10),
  ('প্রথম প্রুফ',                'কম্পোজের পর প্রথম দফা ভুল সংশোধন',                              6, 7),
  ('দ্বিতীয় প্রুফ',              'সংশোধনের পর দ্বিতীয় দফা যাচাই',                                 7, 5),
  ('পৃষ্ঠাসজ্জা (মেকআপ)',        'ফন্ট, শিরোনাম ও পৃষ্ঠা বিন্যাস চূড়ান্ত করা',                     8, 5),
  ('প্রচ্ছদ ডিজাইন',             'প্রচ্ছদ, ফ্ল্যাপ ও ব্যাক কভারের লেখা',                           9, 7),
  ('চূড়ান্ত প্রুফ ও অনুমোদন',    'প্রেসে পাঠানোর আগে শেষ যাচাই ও অনুমোদন',                       10, 3),
  ('ছাপা',                      'প্রেসে মুদ্রণ',                                                 11, 7),
  ('বাঁধাই',                     'বাঁধাই ও প্যাকেজিং',                                            12, 5),
  ('বাজারজাতকরণ',               'প্রি-অর্ডার, অনলাইন প্রচার ও পরিবেশকদের কাছে পাঠানো',            13, 7)
) as v(name, description, sort_order, default_days)
where not exists (select 1 from stages);
