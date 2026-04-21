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

export default function AnalyticsPage() {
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

  if (loading) {
    return (
      <div>
        <div className="skeleton w-32 h-8 mb-4" />
        <div className="skeleton w-32 h-8 mb-4" />
      </div>
    );
  }

  const totalLeads = leads.length;
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const newThisWeek = leads.filter((l) => new Date(l.created_at) >= oneWeekAgo).length;
  const contacted = leads.filter((l) => l.status === "contacted" || l.status === "qualified").length;
  const closed = leads.filter((l) => l.status === "closed").length;
  const conversionRate = totalLeads > 0 ? ((closed / totalLeads) * 100).toFixed(1) : "0";

  const statusCounts = {
    new: leads.filter((l) => l.status === "new").length,
    contacted: leads.filter((l) => l.status === "contacted").length,
    qualified: leads.filter((l) => l.status === "qualified").length,
    closed: leads.filter((l) => l.status === "closed").length,
    lost: leads.filter((l) => l.status === "lost").length,
  };

  return (
    <div>
      <h1>Analytics</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
        <div className="summary-card">
          <h3>Total Leads</h3>
          <p style={{ fontSize: "2rem" }}>{totalLeads}</p>
        </div>
        <div className="summary-card">
          <h3>New This Week</h3>
          <p style={{ fontSize: "2rem" }}>{newThisWeek}</p>
        </div>
        <div className="summary-card">
          <h3>Contacted</h3>
          <p style={{ fontSize: "2rem" }}>{contacted}</p>
        </div>
        <div className="summary-card">
          <h3>Conversion Rate</h3>
          <p style={{ fontSize: "2rem" }}>{conversionRate}%</p>
        </div>
      </div>

      <h2>Leads by Status</h2>
      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "2rem" }}>
        {Object.entries(statusCounts).map(([status, count]) => (
          <div key={status} style={{ padding: "1rem", border: "1px solid #eee", borderRadius: "8px", minWidth: "120px" }}>
            <p style={{ textTransform: "capitalize" }}>{status}</p>
            <p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{count}</p>
          </div>
        ))}
      </div>

      <h2>Leads Per Day (Last 30 Days)</h2>
      <LeadsPerDayChart leads={leads} />
    </div>
  );
}

function LeadsPerDayChart({ leads }: { leads: Lead[] }) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const dailyCounts: Record<string, number> = {};
  for (let i = 30; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dailyCounts[d.toISOString().split("T")[0]] = 0;
  }

  leads.forEach((lead) => {
    const date = new Date(lead.created_at).toISOString().split("T")[0];
    if (dailyCounts[date] !== undefined) {
      dailyCounts[date]++;
    }
  });

  const maxCount = Math.max(...Object.values(dailyCounts), 1);

  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: "2px", height: "200px", padding: "1rem 0" }}>
      {Object.entries(dailyCounts).map(([date, count]) => (
        <div
          key={date}
          title={`${date}: ${count} leads`}
          style={{
            flex: 1,
            height: `${(count / maxCount) * 100}%`,
            background: "#0070f3",
            minHeight: count > 0 ? "4px" : "1px",
            borderRadius: "2px 2px 0 0",
          }}
        />
      ))}
    </div>
  );
}