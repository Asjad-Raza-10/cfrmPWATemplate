# Service Business Boilerplate

A Next.js boilerplate for rapidly deploying isolated marketing + PWA lead dashboard stacks for service business clients.

## Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Authentication:** Clerk
- **Database:** Supabase (PostgreSQL)
- **PWA:** Serwist
- **Push Notifications:** Supabase Edge Function + Web Push API
- **Hosting:** Vercel

## Quick Start

### Prerequisites

- Node.js 18+
- Clerk account
- Supabase account
- Vercel account (for deployment)

### Local Development

1. Clone the repository
2. Copy environment variables:
   ```bash
   cp .env.local.example .env.local
   ```
3. Fill in `.env.local` with your credentials
4. Install dependencies:
   ```bash
   npm install
   ```
5. Run the development server:
   ```bash
   npm run dev
   ```

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key |
| `CLERK_WEBHOOK_SECRET` | Clerk webhook signing secret |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Sign-in URL (default: /sign-in) |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Sign-up URL (default: /sign-up) |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Post sign-in redirect (default: /leads) |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Post sign-up redirect (default: /leads) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `LEADS_API_SECRET` | Secret for external lead API calls |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | VAPID public key for push notifications |
| `VAPID_PRIVATE_KEY` | VAPID private key |
| `VAPID_EMAIL` | Email for VAPID registration |

## Client Provisioning

See the Client Provisioning SOP in PRD.MD for the full checklist. Summary:

1. Create new Clerk application
2. Configure JWT template in Clerk for Supabase
3. Create new Supabase project and run `supabase/init_schema.sql`
4. Configure JWT trust in Supabase
5. Set up Clerk webhook endpoint
6. Generate VAPID keys: `npx web-push generate-vapid-keys`
7. Deploy Supabase Edge Function
8. Configure environment variables
9. Generate brand-specific UI with AI
10. Deploy to Vercel

## Project Structure

```
app/
├── (marketing)/        # Public-facing routes
├── (dashboard)/        # Protected PWA routes
├── api/                # API routes (webhooks, leads)
├── layout.tsx          # Root layout with ClerkProvider
└── sw.ts               # Service worker source
components/
├── ui/                 # Brand components (AI-generated)
├── dashboard/          # Dashboard UI components
└── marketing/          # Marketing site components
lib/
├── supabase/           # Supabase client helpers
└── push/               # Push notification utilities
supabase/
├── init_schema.sql     # Database schema
└── functions/          # Supabase Edge Functions
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
