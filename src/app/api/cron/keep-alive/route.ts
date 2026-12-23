import { supabasePublic } from "@/lib/supabase/public";

// Called once a day by Vercel Cron (see vercel.json) so the free-tier Supabase
// project never sits idle long enough (7 days) to be paused. get_site_stats()
// is a real database query and also refreshes the home-page stats cache.
export async function GET(request: Request) {
  // Vercel sends "Authorization: Bearer <CRON_SECRET>" when that env var is set.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  const { data, error } = await supabasePublic().rpc("get_site_stats");
  if (error) {
    console.error("keep-alive: Supabase query failed", error);
    return Response.json({ ok: false, error: error.message }, { status: 502 });
  }

  return Response.json({
    ok: true,
    ms: Date.now() - started,
    at: new Date().toISOString(),
    hasStats: data != null,
  });
}
