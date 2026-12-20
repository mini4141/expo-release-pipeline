import { cookies } from "next/headers";
import Link from "next/link";
import { coachClient } from "../lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home() {
  const token = (await cookies()).get("coach-token")?.value;
  if (!token) {
    return (
      <main>
        <h1>Coach dashboard</h1>
        <p>You are signed out. <Link href="/login">Sign in</Link></p>
      </main>
    );
  }
  const db = coachClient(token);
  const [{ data: drills }, { data: events }] = await Promise.all([
    db.from("drills").select("id, kind, reps, ts, athletes(name)").order("ts", { ascending: false }).limit(10),
    db.from("app_events").select("channel, event, update_id"),
  ]);

  const perChannel: Record<string, { total: number; byEvent: Record<string, number> }> = {};
  for (const e of events ?? []) {
    const c = (perChannel[e.channel] ??= { total: 0, byEvent: {} });
    c.total += 1;
    c.byEvent[e.event] = (c.byEvent[e.event] ?? 0) + 1;
  }

  return (
    <main>
      <h1>Coach dashboard</h1>
      <h2>Events per channel</h2>
      <table data-testid="channel-table" border={1} cellPadding={8}>
        <thead><tr><th>Channel</th><th>Events</th><th>Breakdown</th></tr></thead>
        <tbody>
          {Object.entries(perChannel).map(([channel, c]) => (
            <tr key={channel} data-testid={`channel-${channel}`}>
              <td>{channel}</td>
              <td data-testid={`count-${channel}`}>{c.total}</td>
              <td>{Object.entries(c.byEvent).map(([k, v]) => `${k}: ${v}`).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Latest drills</h2>
      <ul data-testid="drills">
        {(drills ?? []).map((d) => (
          <li key={d.id}>{String((d.athletes as unknown as { name: string } | null)?.name)} · {d.kind} × {d.reps}</li>
        ))}
      </ul>
    </main>
  );
}
