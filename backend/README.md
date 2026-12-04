# Backend

Notenox initially uses Supabase; a standalone Express/Node API is not required.

Backend-owned resources such as PostgreSQL migrations, Row Level Security policies, and justified Edge Functions belong under `backend/supabase/`.

## Security requirements

- Enable RLS for user-owned data.
- Scope every cloud record to its authenticated owner.
- Never include a service-role key in the mobile app.
- Do not log note content or authentication tokens.

No Supabase project credentials or production schema are configured yet.
