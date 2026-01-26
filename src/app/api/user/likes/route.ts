import { createClient } from "@/lib/supabase/server";

export async function GET(_req: Request) {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    return new Response(JSON.stringify({ error: "API_BASE_URL is not set" }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }

  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const upstreamUrl = `${baseUrl.replace(/\/$/, "")}/user/likes`;

  const res = await fetch(upstreamUrl, {
    method: "GET",
    headers: {
      ...(session?.access_token && {
        authorization: `Bearer ${session.access_token}`,
      }),
    },
  });

  const text = await res.text();
  return new Response(text, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/json",
    },
  });
}
