"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Lead = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  service_requested: string | null;
  status: string;
  internal_notes: string | null;
};

export default function LeadDetailPage({ params }: { params: { id: string } }) {
  const [lead, setLead] = useState<Lead | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function fetchLead() {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );
      const { data } = await supabase.from("leads").select("*").eq("id", params.id).single();
      if (data) setLead(data);
    }
    fetchLead();
  }, [params.id]);

  const handleSave = async () => {
    if (!lead) return;
    setSaving(true);
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const { error } = await supabase
      .from("leads")
      .update({
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        service_requested: lead.service_requested,
        status: lead.status,
        internal_notes: lead.internal_notes,
      })
      .eq("id", lead.id);

    setSaving(false);
    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      setMessage("Saved successfully");
    }
  };

  if (!lead) return <p>Loading...</p>;

  return (
    <div>
      <a href="/leads">&larr; Back to Leads</a>
      <h1>Lead Detail</h1>
      {message && <p>{message}</p>}
      <div style={{ maxWidth: "600px" }}>
        <div style={{ marginBottom: "1rem" }}>
          <label>Name</label>
          <input
            type="text"
            value={lead.name}
            onChange={(e) => setLead({ ...lead, name: e.target.value })}
          />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label>Phone</label>
          <input
            type="text"
            value={lead.phone || ""}
            onChange={(e) => setLead({ ...lead, phone: e.target.value })}
          />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label>Email</label>
          <input
            type="email"
            value={lead.email || ""}
            onChange={(e) => setLead({ ...lead, email: e.target.value })}
          />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label>Service Requested</label>
          <input
            type="text"
            value={lead.service_requested || ""}
            onChange={(e) => setLead({ ...lead, service_requested: e.target.value })}
          />
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label>Status</label>
          <select
            value={lead.status}
            onChange={(e) => setLead({ ...lead, status: e.target.value })}
          >
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="closed">Closed</option>
            <option value="lost">Lost</option>
          </select>
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <label>Internal Notes</label>
          <textarea
            rows={4}
            value={lead.internal_notes || ""}
            onChange={(e) => setLead({ ...lead, internal_notes: e.target.value })}
          />
        </div>
        <button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}