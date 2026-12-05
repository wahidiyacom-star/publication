import { login } from '../actions';

export default async function LoginPage({ searchParams }) {
  const { error } = await searchParams;
  return (
    <div className="card login">
      <h1>ওয়াহিদিয়া প্রকাশনা</h1>
      <p className="muted">প্রোডাকশন ট্র্যাকারে প্রবেশ করুন</p>
      <form action={login} className="grid">
        <label>
          পাসওয়ার্ড
          <input type="password" name="password" required autoFocus />
        </label>
        {error && <p className="error">পাসওয়ার্ড সঠিক নয়।</p>}
        <button className="btn">প্রবেশ</button>
      </form>
    </div>
  );
}
