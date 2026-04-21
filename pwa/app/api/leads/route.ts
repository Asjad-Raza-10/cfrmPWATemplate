import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  const secret = req.headers.get("x-api-secret");
  const isExternal = secret !== null;

  if (isExternal && secret !== process.env.LEADS_API_SECRET) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, phone, email, service_requested } = body;

  if (!name) {
    return Response.json({ error: "name is required" }, { status: 422 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const { data, error } = await supabase
    .from("leads")
    .insert({
      name,
      phone: phone ?? null,
      email: email ?? null,
      service_requested: service_requested ?? null,
      source: isExternal ? "api" : "contact_form",
    })
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ id: data.id }, { status: 201 });
}