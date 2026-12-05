export const STATUS = {
  not_started: { label: 'শুরু হয়নি', tone: 'gray' },
  in_progress: { label: 'চলছে', tone: 'blue' },
  review: { label: 'রিভিউতে', tone: 'yellow' },
  blocked: { label: 'আটকে আছে', tone: 'red' },
  done: { label: 'সম্পন্ন', tone: 'green' },
};

export const PAYMENT = {
  na: { label: 'প্রযোজ্য নয়', tone: 'gray' },
  due: { label: 'বাকি', tone: 'orange' },
  paid: { label: 'পরিশোধিত', tone: 'green' },
};

export const DEADLINE = {
  overdue: { label: 'মেয়াদোত্তীর্ণ', tone: 'red' },
  soon: { label: '৩ দিনের মধ্যে', tone: 'yellow' },
  ok: { label: 'ঠিক আছে', tone: 'gray' },
  done: { label: 'সময়মতো শেষ', tone: 'green' },
  late_done: { label: 'দেরিতে শেষ', tone: 'orange' },
  none: null,
};

const bnDigits = '০১২৩৪৫৬৭৮৯';
export const bn = (v) => String(v ?? '').replace(/[0-9]/g, (d) => bnDigits[d]);

// 'YYYY-MM-DD' → 'DD/MM/YYYY' (বাংলা অঙ্কে)
export function fmtDate(s) {
  if (!s) return '—';
  const [y, m, d] = String(s).slice(0, 10).split('-');
  return bn(`${d}/${m}/${y}`);
}

export function fmtMoney(n) {
  if (n === null || n === undefined || n === '') return '—';
  return '৳' + bn(Number(n).toLocaleString('en-IN'));
}

export function todayDhaka() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
}
