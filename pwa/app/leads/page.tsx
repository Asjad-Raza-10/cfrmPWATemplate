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
  created_at: string;
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLeads() {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );
      const { data } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (data) setLeads(data);
      setLoading(false);
    }
    fetchLeads();
  }, []);

  const handleStatusUpdate = async (id: string, status: string) => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    await supabase.from("leads").update({ status }).eq("id", id);
  };

  if (loading) {
    return (
      <div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-12 mb-2" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <h1>Lead Inbox</h1>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Service</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <a href={`/leads/${lead.id}`}>{lead.name}</a>
                </td>
                <td>{lead.phone}</td>
                <td>{lead.email}</td>
                <td>{lead.service_requested}</td>
                <td>
                  <span className={`badge badge-${lead.status}`}>{lead.status}</span>
                </td>
                <td>{new Date(lead.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}