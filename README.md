# Alora Hub

Internal operating hub for Alora (premium home cleaning).

- Static site: `index.html` (no build step). Deployed on Vercel.
- Sign-in: Supabase auth on the client-app project (`vahlgpyvakkystoclssl`); only users in `public.admins` can load or save.
- Hub data (supplies, equipment, hand-off ladder, supply-run day): table `public.hub_state`, row `main`.
- Daily checklist: same `alora_ops` row (`main`) used by Alora Ops in the SOPs project (`skftwnglzecrbzoyfotr`), so both stay in sync.
- Homes, visits, quality, team and money still show sample data.
