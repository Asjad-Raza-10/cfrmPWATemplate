**SERVICE BUSINESS BOILERPLATE**

**Product Requirements & Architecture Document**

_Next.js · Clerk · Supabase · Vercel_

Version 1.0 · April 2026

_Prepared for AI-assisted development handoff_

**Document Purpose**

This document is the single source of truth for building a reusable Next.js boilerplate that can be rapidly deployed as isolated marketing + PWA dashboard stacks for service business clients. It is structured as an agent-ready handoff: each section contains explicit decisions, rationale, file paths, SQL, and pseudocode so that a code-generation agent can implement without ambiguity.

_Audience: AI coding agents (Cursor, Claude, Copilot) and senior developers._

# **1\. Product Overview**

## **1.1 Objective**

Build a single, version-controlled Next.js repository that serves as the master boilerplate for rapidly deploying isolated marketing + PWA lead dashboard stacks for service business clients. The boilerplate must have zero opinion on visual design - its entire value is in a rock-solid, pre-wired backend, authentication infrastructure, and data pipeline so that an AI coding agent can generate brand-specific UI on top of it in one pass.

## **1.2 Non-Goals**

- Shared multi-tenant database - each client is fully isolated (Silo model).
- Custom admin panel for managing all clients - each deployment is self-contained.
- Opinionated UI component library - styling is intentionally left to AI generation at deploy time.
- Email / SMS marketing features - out of scope for v1.

## **1.3 Success Criteria**

- A developer can clone the repo, paste environment variables, and run locally in under 10 minutes.
- A new client can be provisioned end-to-end (auth + DB + deploy) in under 60 minutes following the SOP.
- The marketing site contact form successfully creates a lead in Supabase and fires a push notification to the client's device within 5 seconds.
- The dashboard is installable as a PWA on iOS and Android.
- RLS policies block all cross-user data access by default.

# **2\. Technology Stack & Key Decisions**

| **Layer**            | **Technology**                                     | **Decision Rationale**                                                                                                                         |
| -------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework            | Next.js 14+ (App Router)                           | Server Components, Route Handlers, and built-in PWA-friendly architecture. App Router required for layout-based auth guards.                   |
| Authentication       | Clerk                                              | Fastest path to production auth with webhooks, JWTs, and hosted UI. Each client gets a dedicated Clerk application - no shared tenant.         |
| Database             | Supabase (PostgreSQL)                              | Managed Postgres with built-in RLS, Realtime subscriptions, and Edge Functions. One isolated project per client.                               |
| PWA / Service Worker | Serwist (next-pwa successor)                       | Active maintained fork of next-pwa with App Router support. Handles manifest injection, precaching, and push event routing automatically.      |
| Push Notifications   | Supabase DB Trigger → Edge Function → Web Push API | Keeps the push pipeline serverless. No polling. Sub-second latency from lead insert to device notification.                                    |
| Hosting              | Vercel (primary) / Netlify (fallback)              | Zero-config Next.js deploys. Environment variables scoped per deployment.                                                                      |
| Styling              | Intentionally omitted                              | Tailwind CSS is the recommended choice but left for AI generation step to avoid locking the boilerplate to a specific design system.           |
| Lead Capture         | Native form (primary) + generic inbound API route  | Contact form embedded on marketing site. A catch-all /api/leads route accepts POST from third-party sources (Zapier, Typeform webhooks, etc.). |

**→** _Why Serwist over next-pwa? The original next-pwa package is unmaintained and breaks with App Router. Serwist (@serwist/next) is the community-maintained successor with identical DX and active releases as of 2025._

**→** _Why Edge Function for push vs. a Next.js API route? The trigger must fire on DB insert regardless of whether the Next.js server is awake. A Supabase Edge Function attached to a pg_net call is always-on and has no cold-start dependency on Vercel._

# **3\. Repository & Folder Structure**

## **3.1 Root Layout**

The repository is a single Next.js monorepo. The marketing site and dashboard coexist in the same codebase and are separated by App Router route groups. This eliminates the need for a monorepo tool (Turborepo, etc.) and keeps deployment simple - one Vercel project, two logical apps.

/ ← repo root

├── app/

│ ├── (marketing)/ ← public-facing routes (no auth)

│ │ ├── layout.tsx ← marketing shell layout

│ │ ├── page.tsx ← homepage

│ │ ├── about/page.tsx

│ │ └── contact/page.tsx ← lead capture form lives here

│ ├── (dashboard)/ ← protected PWA routes

│ │ ├── layout.tsx ← dashboard shell + auth guard

│ │ ├── leads/page.tsx ← lead inbox (table view)

│ │ ├── leads/\[id\]/page.tsx← lead detail / edit

│ │ ├── analytics/page.tsx ← summary cards + charts

│ │ └── settings/page.tsx ← push subscription mgmt + profile

│ ├── api/

│ │ ├── webhooks/

│ │ │ └── clerk/route.ts ← Clerk → Supabase user sync

│ │ └── leads/

│ │ └── route.ts ← inbound lead POST (form + 3rd party)

│ ├── layout.tsx ← root layout (ClerkProvider)

│ └── globals.css

├── components/

│ ├── ui/ ← AI-generated brand components go here

│ ├── dashboard/ ← table, cards, lead row, etc.

│ └── marketing/ ← hero, nav, contact form, etc.

├── lib/

│ ├── supabase/ ← client + server Supabase helpers

│ │ ├── client.ts ← browser client (anon key)

│ │ ├── server.ts ← server client (service role, webhooks)

│ │ └── types.ts ← generated DB types

│ ├── push/ ← VAPID helpers, subscription utils

│ └── utils.ts

├── public/

│ ├── manifest.json ← PWA manifest

│ ├── sw.js ← compiled by Serwist at build time

│ └── icons/ ← PWA icons (192, 512, maskable)

├── supabase/

│ ├── init_schema.sql ← run once per client deployment

│ └── functions/

│ └── push-notify/ ← Edge Function for Web Push

│ └── index.ts

├── .env.local.example ← all required env vars documented

├── middleware.ts ← Clerk auth middleware (route protection)

└── next.config.ts ← Serwist plugin wired here

## **3.2 Route Group Strategy**

Next.js route groups (folders wrapped in parentheses) are a zero-cost abstraction - they organize routes without affecting the URL path. This means:

- app/(marketing)/page.tsx serves at /
- app/(dashboard)/leads/page.tsx serves at /leads
- Each group has its own layout.tsx so the marketing shell and dashboard shell are completely independent trees with no shared chrome.

**→** _The dashboard layout.tsx is the single enforcement point for authentication. It calls Clerk's auth() and redirects unauthenticated users to /sign-in before any dashboard page renders._

# **4\. Database Schema (init_schema.sql)**

The following SQL file is run once against each new client's Supabase project. It creates all required tables, configures Row Level Security, and sets up the Clerk JWT integration. The agent must create this file at supabase/init_schema.sql exactly.

## **4.1 Complete init_schema.sql**

\-- ============================================================

\-- init_schema.sql

\-- Run once per new client Supabase project.

\-- Requires: Clerk JWT secret configured in Supabase Dashboard

\-- Dashboard > Auth > JWT Secrets > Add JWKS URL from Clerk

\-- ============================================================

\-- 1. USERS mirror table (synced from Clerk via webhook)

CREATE TABLE IF NOT EXISTS public.users (

id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

clerk_id TEXT UNIQUE NOT NULL,

email TEXT,

full_name TEXT,

role TEXT NOT NULL DEFAULT 'owner',

created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

\-- 2. LEADS table

CREATE TABLE IF NOT EXISTS public.leads (

id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

name TEXT NOT NULL,

phone TEXT,

email TEXT,

service_requested TEXT,

status TEXT NOT NULL DEFAULT 'new'

CHECK (status IN ('new','contacted','qualified','closed','lost')),

internal_notes TEXT,

source TEXT NOT NULL DEFAULT 'contact_form'

CHECK (source IN ('contact_form','api','manual')),

created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

\-- 3. PUSH SUBSCRIPTIONS table

CREATE TABLE IF NOT EXISTS public.push_subscriptions (

id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

clerk_id TEXT NOT NULL REFERENCES public.users(clerk_id) ON DELETE CASCADE,

endpoint TEXT UNIQUE NOT NULL,

p256dh TEXT NOT NULL,

auth_key TEXT NOT NULL,

created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

\-- 4. Auto-update updated_at on leads

CREATE OR REPLACE FUNCTION public.set_updated_at()

RETURNS TRIGGER AS \$\$

BEGIN NEW.updated_at = NOW(); RETURN NEW; END;

\$\$ LANGUAGE plpgsql;

CREATE TRIGGER leads_updated_at

BEFORE UPDATE ON public.leads

FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

\-- 5. ENABLE RLS on all tables

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

\-- 6. RLS POLICIES

\-- Clerk JWT sub claim maps to users.clerk_id

\-- auth.jwt()->>'sub' returns the Clerk user ID from the token

CREATE POLICY "Users can read their own record"

ON public.users FOR SELECT

USING (clerk_id = auth.jwt()->>'sub');

CREATE POLICY "Authenticated users can read all leads"

ON public.leads FOR SELECT

USING (auth.jwt()->>'sub' IS NOT NULL);

CREATE POLICY "Authenticated users can insert leads"

ON public.leads FOR INSERT

WITH CHECK (auth.jwt()->>'sub' IS NOT NULL);

CREATE POLICY "Authenticated users can update leads"

ON public.leads FOR UPDATE

USING (auth.jwt()->>'sub' IS NOT NULL);

CREATE POLICY "Users manage their own push subscriptions"

ON public.push_subscriptions FOR ALL

USING (clerk_id = auth.jwt()->>'sub')

WITH CHECK (clerk_id = auth.jwt()->>'sub');

\-- 7. Service-role bypass for webhook inserts (Clerk bridge)

\-- The Next.js webhook route uses the SERVICE_ROLE key,

\-- which bypasses RLS automatically. No extra policy needed.

## **4.2 Clerk JWT Configuration in Supabase**

After creating the Supabase project, the developer must configure Supabase to trust Clerk-issued JWTs. This is a one-time manual step per client:

- In Clerk Dashboard: go to JWT Templates → Create new → choose "Supabase" preset. Copy the JWKS endpoint URL.
- In Supabase Dashboard: go to Authentication → JWT Settings → paste the Clerk JWKS URL as a trusted JWT secret source.
- The RLS policies use auth.jwt()->>'sub' which Supabase resolves from the Clerk JWT sub claim (the Clerk user ID).

**→** _The Supabase anon key is safe to use on the client because RLS enforces access control at the DB layer. No row is accessible without a valid Clerk JWT._

# **5\. Auth-to-Database Bridge**

## **5.1 Architecture Overview**

When a user signs up via Clerk, Clerk fires a user.created webhook to the Next.js API. The route handler verifies the Svix signature, extracts the user payload, and inserts a mirrored record into public.users using the Supabase service role key (bypasses RLS). This gives the dashboard a DB-level user record to join against without exposing any secret to the client.

## **5.2 Webhook Route (app/api/webhooks/clerk/route.ts)**

import { Webhook } from "svix";

import { headers } from "next/headers";

import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {

const payload = await req.text();

const headersList = headers();

// 1. Verify Svix signature - reject if invalid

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

// 2. Handle user.created

if (event.type === "user.created") {

const supabase = createClient({ useServiceRole: true });

const { id, email_addresses, first_name, last_name } = event.data;

await supabase.from("users").upsert({

clerk_id: id,

email: email_addresses\[0\]?.email_address ?? null,

full_name: \[first_name, last_name\].filter(Boolean).join(" ") || null,

role: "owner",

}, { onConflict: "clerk_id" });

}

// 3. Handle user.updated (keep mirror in sync)

if (event.type === "user.updated") {

const supabase = createClient({ useServiceRole: true });

const { id, email_addresses, first_name, last_name } = event.data;

await supabase.from("users")

.update({

email: email_addresses\[0\]?.email_address ?? null,

full_name: \[first_name, last_name\].filter(Boolean).join(" ") || null,

})

.eq("clerk_id", id);

}

return new Response("OK", { status: 200 });

}

## **5.3 Supabase Server Client (lib/supabase/server.ts)**

import { createClient as \_create } from "@supabase/supabase-js";

interface Options { useServiceRole?: boolean; clerkToken?: string; }

export function createClient({ useServiceRole, clerkToken }: Options = {}) {

const key = useServiceRole

? process.env.SUPABASE_SERVICE_ROLE_KEY!

: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

return \_create(

process.env.NEXT_PUBLIC_SUPABASE_URL!,

key,

clerkToken

? { global: { headers: { Authorization: \`Bearer \${clerkToken}\` } } }

: undefined

);

}

// Usage in Server Components / Route Handlers:

// import { auth } from "@clerk/nextjs/server";

// const { getToken } = auth();

// const token = await getToken({ template: "supabase" });

// const supabase = createClient({ clerkToken: token });

## **5.4 Supabase Browser Client (lib/supabase/client.ts)**

import { createClient as \_create } from "@supabase/supabase-js";

import { useAuth } from "@clerk/nextjs";

import { useMemo } from "react";

export function useSupabaseClient() {

const { getToken } = useAuth();

return useMemo(() => \_create(

process.env.NEXT_PUBLIC_SUPABASE_URL!,

process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,

{

global: {

fetch: async (url, options = {}) => {

const token = await getToken({ template: "supabase" });

return fetch(url, {

...options,

headers: {

...(options.headers as Record&lt;string, string&gt;),

...(token ? { Authorization: \`Bearer \${token}\` } : {}),

}

});

}

}

}

), \[getToken\]);

}

# **6\. Lead Capture Pipeline**

## **6.1 Sources**

The boilerplate supports two lead entry points. Both funnel into the same Supabase leads table via the same API route, so adding sources later requires no schema changes.

| **Source**                  | **Implementation**                                                                                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marketing site contact form | React form in app/(marketing)/contact/page.tsx POSTs to /api/leads with JSON body. No third-party form service required.                                                      |
| External webhooks / Zapier  | Same /api/leads route accepts POST from any source. Caller passes an API_SECRET header for lightweight auth. Typeform, Zapier, and Make.com all support custom webhook steps. |

## **6.2 Inbound API Route (app/api/leads/route.ts)**

import { createClient } from "@/lib/supabase/server";

import { triggerPushNotification } from "@/lib/push/trigger";

export async function POST(req: Request) {

// Lightweight auth for external callers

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

const supabase = createClient({ useServiceRole: true });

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

// Fire push notification (non-blocking)

triggerPushNotification({

title: "New Lead",

body: \`\${name}\${service_requested ? " - " + service_requested : ""}\`,

}).catch(console.error);

return Response.json({ id: data.id }, { status: 201 });

}

# **7\. PWA & Push Notification Architecture**

## **7.1 Recommended Approach: Serwist**

Use @serwist/next (Serwist). It is the actively maintained successor to next-pwa, compatible with the App Router, and handles service worker compilation, manifest injection, and push event routing with minimal configuration.

## **7.2 next.config.ts Setup**

import withSerwist from "@serwist/next";

const withPWA = withSerwist({

swSrc: "app/sw.ts", // your service worker source

swDest: "public/sw.js", // compiled output

disable: process.env.NODE_ENV === "development",

});

export default withPWA({

// your existing next config

});

## **7.3 Service Worker (app/sw.ts)**

import { defaultCache } from "@serwist/next/worker";

import { Serwist } from "serwist";

const serwist = new Serwist({

precacheEntries: self.\_\_SW_MANIFEST,

skipWaiting: true,

clientsClaim: true,

navigationPreload: true,

runtimeCaching: defaultCache,

});

// Handle push events from Supabase Edge Function

self.addEventListener("push", (event) => {

const data = event.data?.json() ?? {};

event.waitUntil(

self.registration.showNotification(data.title ?? "New Lead", {

body: data.body ?? "A new lead has arrived.",

icon: "/icons/icon-192.png",

badge: "/icons/badge-72.png",

data: { url: "/leads" },

})

);

});

// Clicking the notification opens the leads page

self.addEventListener("notificationclick", (event) => {

event.notification.close();

event.waitUntil(

clients.openWindow(event.notification.data?.url ?? "/leads")

);

});

serwist.addEventListeners();

## **7.4 PWA Manifest (public/manifest.json)**

{

"name": "CLIENT_NAME Dashboard",

"short_name": "Dashboard",

"description": "Lead management dashboard",

"start_url": "/leads",

"display": "standalone",

"background_color": "#ffffff",

"theme_color": "#000000",

"orientation": "portrait",

"icons": \[

{ "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },

{ "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },

{ "src": "/icons/icon-512-maskable.png", "sizes": "512x512",

"type": "image/png", "purpose": "maskable" }

\]

}

**→** _Replace CLIENT_NAME, background_color, and theme_color during the AI UI generation step (Step 5 of the SOP). The rest of the manifest is stable across clients._

## **7.5 Push Notification Architecture**

### **Recommended: Supabase DB Trigger → Edge Function → Web Push API**

This is the recommended architecture over Supabase Realtime websockets because it is entirely serverless, fires on every insert without requiring an active client connection, and does not depend on the Next.js server being warm on Vercel.

| **Step**                    | **What happens**                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1\. Lead inserted           | /api/leads route inserts a row into public.leads using the service role.                                                                       |
| 2\. DB Trigger fires        | A Postgres trigger on INSERT calls pg_net.http_post() to invoke the Supabase Edge Function.                                                    |
| 3\. Edge Function runs      | push-notify/index.ts queries push_subscriptions for all registered endpoints and sends a Web Push payload to each using the VAPID private key. |
| 4\. Service Worker receives | The push event in sw.ts fires showNotification() on the device.                                                                                |
| 5\. User taps notification  | notificationclick opens /leads in the PWA.                                                                                                     |

### **DB Trigger SQL (add to init_schema.sql)**

\-- Enable pg_net extension (one-time per project)

CREATE EXTENSION IF NOT EXISTS pg_net;

\-- Trigger function: calls Edge Function on new lead

CREATE OR REPLACE FUNCTION public.notify_new_lead()

RETURNS TRIGGER AS \$\$

BEGIN

PERFORM pg_net.http_post(

url := current_setting('app.edge_function_url') || '/push-notify',

headers := jsonb_build_object(

'Content-Type', 'application/json',

'Authorization', 'Bearer ' || current_setting('app.service_role_key')

),

body := jsonb_build_object(

'lead_id', NEW.id,

'lead_name', NEW.name,

'lead_service',NEW.service_requested

)::text

);

RETURN NEW;

END;

\$\$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_new_lead

AFTER INSERT ON public.leads

FOR EACH ROW EXECUTE FUNCTION public.notify_new_lead();

\-- Set config vars (run after trigger creation)

ALTER DATABASE postgres

SET app.edge_function_url = '<https://YOUR_PROJECT.supabase.co/functions/v1>';

ALTER DATABASE postgres

SET app.service_role_key = 'YOUR_SERVICE_ROLE_KEY';

### **Edge Function (supabase/functions/push-notify/index.ts)**

import { serve } from "<https://deno.land/std/http/server.ts>";

import { createClient } from "<https://esm.sh/@supabase/supabase-js>";

import webpush from "npm:web-push";

const supabase = createClient(

Deno.env.get("SUPABASE_URL")!,

Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!

);

webpush.setVapidDetails(

"mailto:" + Deno.env.get("VAPID_EMAIL")!,

Deno.env.get("NEXT_PUBLIC_VAPID_PUBLIC_KEY")!,

Deno.env.get("VAPID_PRIVATE_KEY")!

);

serve(async (req) => {

const { lead_name, lead_service } = await req.json();

const { data: subs } = await supabase

.from("push_subscriptions")

.select("endpoint, p256dh, auth_key");

const payload = JSON.stringify({

title: "New Lead",

body: \`\${lead_name}\${lead_service ? " - " + lead_service : ""}\`,

});

await Promise.allSettled(

(subs ?? \[\]).map(sub =>

webpush.sendNotification(

{ endpoint: sub.endpoint,

keys: { p256dh: sub.p256dh, auth: sub.auth_key } },

payload

)

)

);

return new Response("OK", { status: 200 });

});

**→** _Promise.allSettled is intentional - a single stale/expired subscription should not block notifications to all other devices. Failed sends should be logged and pruned in a follow-up cleanup job._

# **8\. Middleware & Route Protection**

## **8.1 middleware.ts**

Clerk middleware runs at the Edge before every request. All /dashboard/\* routes (and API routes that require auth) are protected. The marketing site is fully public.

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher(\[

"/",

"/about(.\*)",

"/contact(.\*)",

"/api/leads(.\*)", // public - contact form posts here unauthenticated

"/api/webhooks/(.\*)", // Svix-signed - auth handled inside route

"/sign-in(.\*)",

"/sign-up(.\*)",

\]);

export default clerkMiddleware((auth, req) => {

if (!isPublicRoute(req)) auth().protect();

});

export const config = {

matcher: \["/((?!\_next|\[^?\]\*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).\*)","/(api|trpc)(.\*)"\],

};

## **8.2 Dashboard Layout Auth Guard (app/(dashboard)/layout.tsx)**

import { auth } from "@clerk/nextjs/server";

import { redirect } from "next/navigation";

export default async function DashboardLayout({

children,

}: {

children: React.ReactNode;

}) {

const { userId } = auth();

if (!userId) redirect("/sign-in");

return (

&lt;div className="dashboard-shell"&gt;

{/\* AI generates sidebar / nav here \*/}

&lt;main&gt;{children}&lt;/main&gt;

&lt;/div&gt;

);

}

# **9\. Environment Variables (.env.local.example)**

Every variable below is required. The agent must create .env.local.example at the repo root with these keys and placeholder values. The provisioning SOP instructs developers to copy this file to .env.local and fill in real values.

\# ── Clerk ──────────────────────────────────────────────────

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_REPLACE_ME

CLERK_SECRET_KEY=sk_test_REPLACE_ME

CLERK_WEBHOOK_SECRET=whsec_REPLACE_ME

\# Sign-in / sign-up URLs (Clerk hosted pages)

NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in

NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/leads

NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/leads

\# ── Supabase ────────────────────────────────────────────────

NEXT_PUBLIC_SUPABASE_URL=<https://YOUR_PROJECT.supabase.co>

NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJREPLACE_ME

SUPABASE_SERVICE_ROLE_KEY=eyJREPLACE_ME

\# ── Leads API ───────────────────────────────────────────────

\# Secret header value for external webhook callers (Zapier, etc.)

LEADS_API_SECRET=GENERATE_A_RANDOM_STRING

\# ── Web Push / VAPID ────────────────────────────────────────

\# Generate with: npx web-push generate-vapid-keys

NEXT_PUBLIC_VAPID_PUBLIC_KEY=REPLACE_ME

VAPID_PRIVATE_KEY=REPLACE_ME

VAPID_EMAIL=<admin@yourclientdomain.com>

# **10\. Dashboard UI - Base Views**

The following views are the minimum required in the boilerplate. They must be functional but visually unstyled - all styling is applied by the AI generation step. Each page spec below is written as agent instructions.

## **10.1 Lead Inbox (/leads)**

- Fetch all leads from Supabase ordered by created_at DESC using useSupabaseClient hook.
- Render a table with columns: Name, Phone, Email, Service Requested, Status (badge), Created At, Actions.
- Status badge must reflect the 5 states from the schema: new, contacted, qualified, closed, lost.
- Each row has an Edit button linking to /leads/\[id\].
- A "Mark as Contacted" quick-action updates status inline without a page reload.
- Empty state: render a placeholder card with message "No leads yet. Share your contact form to get started."
- Real-time: subscribe to Supabase Realtime on the leads table so new rows appear without refresh.

## **10.2 Lead Detail (/leads/\[id\])**

- Fetch single lead by ID. Render all fields as an editable form.
- Save button calls PATCH to Supabase. Show a success toast on save.
- Internal notes field is a textarea - this is the primary CRM field for the owner.
- Status is a select dropdown with the 5 allowed values.
- Back button returns to /leads.

## **10.3 Analytics (/analytics)**

- Summary cards (4): Total Leads, New This Week, Contacted, Conversion Rate (closed / total).
- Bar chart: leads per day for the last 30 days. Fetch from Supabase with a date group-by query.
- Donut chart: lead status breakdown.
- Use a lightweight charting library - Recharts is recommended (no SSR issues with Next.js).

## **10.4 Settings (/settings)**

- Push notification opt-in section: button to request notification permission and save PushSubscription to push_subscriptions table.
- Show current subscription status (active / not subscribed).
- Button to unsubscribe (deletes the row from push_subscriptions).
- Profile section: display Clerk user name + email (read-only, managed in Clerk).

# **11\. Client Provisioning SOP**

This is the repeatable checklist for spinning up a new client. Estimated time: 45-60 minutes end-to-end for the first run, 20-30 minutes once the SOP is memorized.

| **Step**             | **Action**                                                                                                                                  | **Output / Notes**                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1\. Auth Setup       | Create new Clerk application. Copy publishable key + secret key.                                                                            | NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY                                |
| 2\. JWT Template     | In Clerk: JWT Templates → Supabase preset. Copy JWKS URL.                                                                                   | Needed for Supabase JWT config in Step 4.                                          |
| 3\. Database Setup   | Create new Supabase project. Run supabase/init_schema.sql in the SQL editor.                                                                | NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY |
| 4\. JWT Trust        | In Supabase: Auth → JWT Settings → paste Clerk JWKS URL.                                                                                    | Enables RLS to parse Clerk tokens.                                                 |
| 5\. Webhook Bridge   | In Clerk: Webhooks → add endpoint → URL: <https://YOURDOMAIN/api/webhooks/clerk> → events: user.created, user.updated. Copy signing secret. | CLERK_WEBHOOK_SECRET                                                               |
| 6\. VAPID Keys       | Run: npx web-push generate-vapid-keys. Copy both keys.                                                                                      | NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY                                    |
| 7\. Edge Function    | Deploy supabase/functions/push-notify with env vars set in Supabase Dashboard.                                                              | Requires VAPID keys + service role key in Edge Function env.                       |
| 8\. Env Config       | Clone repo. cp .env.local.example .env.local. Fill in all values.                                                                           | Run npm run dev to verify locally.                                                 |
| 9\. AI UI Generation | Pass the repo to AI coding assistant with client brief: brand colors, font, copy, logo.                                                     | Agent fills components/ui/, components/marketing/, globals.css.                    |
| 10\. Deploy          | Push to GitHub. Connect to Vercel. Set env vars in Vercel dashboard. Deploy.                                                                | Production URL. Set as Clerk webhook endpoint.                                     |

# **12\. Agent Implementation Plan**

Hand the following task list to an AI coding agent in order. Each phase is a discrete unit of work with clear acceptance criteria. Do not begin a phase until the prior phase passes its criteria.

## **Phase 1 - Project Scaffold**

- Run: npx create-next-app@latest boilerplate --typescript --app --no-tailwind --no-src-dir
- Install core dependencies: @clerk/nextjs, @supabase/supabase-js, @serwist/next, serwist, svix, web-push, @types/web-push
- Create the full folder structure exactly as specified in Section 3.1.
- Create .env.local.example with all variables from Section 9.

_Acceptance criteria: npm run dev starts without errors. All folders exist._

## **Phase 2 - Auth & Middleware**

- Create middleware.ts from Section 8.1.
- Wrap app/layout.tsx with ClerkProvider.
- Create app/(dashboard)/layout.tsx with auth guard from Section 8.2.
- Create placeholder sign-in page at app/sign-in/\[\[...sign-in\]\]/page.tsx using Clerk's &lt;SignIn /&gt; component.

_Acceptance criteria: Navigating to /leads without auth redirects to /sign-in. Signing in redirects to /leads._

## **Phase 3 - Database & Bridge**

- Create supabase/init_schema.sql from Section 4.1 (including the push notify trigger SQL from Section 7.5).
- Create lib/supabase/server.ts from Section 5.3.
- Create lib/supabase/client.ts from Section 5.4.
- Create app/api/webhooks/clerk/route.ts from Section 5.2.

_Acceptance criteria: Webhook route returns 400 on bad signature. Returns 200 and inserts row on valid user.created payload (test with Clerk dashboard test event)._

## **Phase 4 - Lead Capture**

- Create app/api/leads/route.ts from Section 6.2 (without the push trigger call for now - add a TODO comment).
- Create a minimal contact form component at components/marketing/ContactForm.tsx. No styling required.
- Wire the form into app/(marketing)/contact/page.tsx.

_Acceptance criteria: Submitting the form with a name creates a row in the leads table. Missing name returns 422._

## **Phase 5 - PWA Setup**

- Configure next.config.ts with Serwist from Section 7.2.
- Create app/sw.ts from Section 7.3.
- Create public/manifest.json from Section 7.4.
- Add &lt;link rel="manifest"&gt; and viewport meta tags to app/layout.tsx.
- Add placeholder icons to public/icons/ (any PNG works for local testing).

_Acceptance criteria: Running npm run build generates public/sw.js. Chrome DevTools Application tab shows the PWA as installable._

## **Phase 6 - Push Notifications**

- Create supabase/functions/push-notify/index.ts from Section 7.5.
- Create lib/push/ directory with a subscribe.ts helper that calls navigator.serviceWorker and saves the PushSubscription to Supabase.
- Wire the subscribe helper into app/(dashboard)/settings/page.tsx.
- Add the push trigger call back into app/api/leads/route.ts (remove the TODO).

_Acceptance criteria: Installing the PWA, enabling notifications in Settings, and submitting the contact form results in a push notification on the device within 5 seconds._

## **Phase 7 - Dashboard Views**

- Build all four dashboard pages from Section 10 with functional data-fetching and zero styling.
- Lead inbox with Supabase Realtime subscription.
- Lead detail edit form.
- Analytics with Recharts bar + donut charts.
- Settings push subscription management.

_Acceptance criteria: All pages load without errors. Data fetches correctly. Real-time update on the inbox fires when a new lead is inserted directly in Supabase._

## **Phase 8 - Hardening & Local Dev QA**

- Add error boundaries to all dashboard pages.
- Add loading skeletons to lead inbox and analytics.
- Verify npm run dev and npm run build both succeed from a fresh clone with only .env.local populated.
- Write a README.md covering: local setup, SOP reference, env var table, and how to deploy.

_Acceptance criteria: A developer with no prior context can clone the repo and reach a working local environment in under 10 minutes following the README._

# **13\. Open Questions & Future Scope**

## **13.1 Deferred Decisions**

| **Topic**                   | **Decision deferred because...**                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Multi-user roles per tenant | Current schema has role column on users table as a stub. Role-based RLS policies not yet written. Defer until a client requires staff access.                            |
| Push subscription cleanup   | Stale subscriptions accumulate when users uninstall the PWA. A cron job or Edge Function cleanup task is needed in v1.1.                                                 |
| Email notifications         | Resend or Postmark integration not scoped for v1. The lead insert route has a clear extension point for adding email after push.                                         |
| Subdomain routing           | Marketing site and dashboard can be split to different domains/subdomains via Vercel's built-in domain routing. No code changes required - handled at the hosting layer. |
| Analytics depth             | v1 analytics are read from the leads table directly. A dedicated analytics events table or a tool like PostHog is a natural v2 addition.                                 |
| Offline support             | Serwist precaches the dashboard shell. Full offline lead entry with background sync is a v2 feature using the Background Sync API.                                       |

## **13.2 Security Hardening (post-MVP)**

- Add rate limiting to /api/leads to prevent form spam (Upstash Redis + @upstash/ratelimit recommended).
- Add CAPTCHA to the marketing contact form (Cloudflare Turnstile - free, no friction).
- Rotate LEADS_API_SECRET per client and store in a secrets manager for production deployments.
- Audit Supabase RLS policies with a penetration test before any client goes live with sensitive data.

_End of Document_

Service Business Boilerplate · PRD v1.0 · April 2026