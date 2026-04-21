import { Webhook } from "svix";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  const payload = await req.text();
  const headersList = await headers();

  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);
  let event: any;

  try {
    event = wh.verify(payload, {
      "svix-id": headersList.get("svix-id") ?? "",
      "svix-timestamp": headersList.get("svix-timestamp") ?? "",
      "svix-signature": headersList.get("svix-signature") ?? "",
    });
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  if (event.type === "user.created") {
    const { id, email_addresses, first_name, last_name } = event.data;
    await supabase.from("users").upsert(
      {
        clerk_id: id,
        email: email_addresses[0]?.email_address ?? null,
        full_name: [first_name, last_name].filter(Boolean).join(" ") || null,
        role: "owner",
      },
      { onConflict: "clerk_id" }
    );
  }

  if (event.type === "user.updated") {
    const { id, email_addresses, first_name, last_name } = event.data;
    await supabase
      .from("users")
      .update({
        email: email_addresses[0]?.email_address ?? null,
        full_name: [first_name, last_name].filter(Boolean).join(" ") || null,
      })
      .eq("clerk_id", id);
  }

  return new Response("OK", { status: 200 });
}