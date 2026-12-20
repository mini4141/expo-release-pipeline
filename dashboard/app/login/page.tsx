import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { anonClient } from "../../lib/supabase";

async function signIn(form: FormData) {
  "use server";
  const { data, error } = await anonClient().auth.signInWithPassword({
    email: String(form.get("email")),
    password: String(form.get("password")),
  });
  if (error || !data.session) redirect("/login?error=1");
  (await cookies()).set("coach-token", data.session.access_token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600 });
  redirect("/");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main>
      <h1>Coach sign in</h1>
      {error && <p role="alert">Sign-in failed.</p>}
      <form action={signIn} style={{ display: "grid", gap: 8, maxWidth: 320 }}>
        <input name="email" type="email" placeholder="email" required />
        <input name="password" type="password" placeholder="password" required />
        <button type="submit">Sign in</button>
      </form>
    </main>
  );
}
