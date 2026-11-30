# Edge Functions (future)

Server code that must not run in the browser goes here, one folder per function.
Supabase runs them for you, so there is no server to maintain.

Planned:

| Function | Purpose |
| --- | --- |
| `mpesa-stk-push/` | Send an M-Pesa payment prompt to the client's phone for the deposit (Safaricom Daraja) |
| `mpesa-callback/` | Receive Safaricom's payment confirmation and mark the deposit as paid |
| `notify-billy/` | Text or WhatsApp Billy when a new request arrives (database webhook → Africa's Talking) |

Create one with `npx supabase functions new <name>` from `server/`, keep secrets
(API keys) in **Supabase → Edge Functions → Secrets**, never in `client/`.
