# SAU Mess · Special dinner scanner

Use the mobile site over HTTPS at scan.saumess.in. This branch handles the 30 December 2026 dinner. Old card numbers and QR links are not valid passes.

## Cloudflare Pages

1. Use Node 24, npm ci, npm test and npm run build. Publish dist.
2. Supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as build variables. VITE_SUPABASE_ANON_KEY remains a fallback. Never use the service role or an email or pass signing secret.
3. The SQL migration depends on the dinner schema in the web project. It is already applied to the connected Supabase project. For staging, apply the dinner schema before this migration. Run tests/counter.sql against staging to verify permissions and single use. The test rolls back its fixtures.
4. Give each worker a confirmed Supabase Auth account. Add its verified UUID to public.dinner_operators with role scanner and active true. Admin operators can scan too. Disable departing operators, revoke their sessions and sign out on shared phones. Browser sessions are memory-only.
5. Test on real phones using a staging pass before opening the event. Check both meal types, simultaneous scans, duplicate attempts, camera permissions, connectivity and the admin totals. Leave scanning closed until service begins.

## Counter guide

- Sign in, select Veg or Non-veg and allow the rear camera. Use Switch to change lanes. Keep the QR inside the guide.
- Green means serve one meal. Remove the pass and tap Next pass. Red means do not serve. Amber means stop and read the instruction. A wrong-counter scan preserves the unused pass.
- During a connection failure, keep the student at the counter and retry the same scan. A recorded response means that attempt already committed. Ask the lead to check whether a meal was served before proceeding. Never issue a second meal. No offline approvals.
- Counts show confirmed check-ins, refresh after a scan and poll every ten seconds while visible. Camera frames are decoded locally. The scanner sends a SHA-256 digest and random attempt ID to the authenticated dinner_counter RPC. Authorization, event status and the single-use update are enforced in Postgres. The scanner never downloads the student roster or payment records.
