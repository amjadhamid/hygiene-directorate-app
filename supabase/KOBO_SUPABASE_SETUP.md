# Kobo to Supabase setup

## Project values

- Kobo server: `https://kf.kobotoolbox.org`
- Kobo asset UID: `aZtRgbTm7dRfYkvtwgj8ZW`
- Supabase project: `ybfwevuklamsvduxracg`

## Supabase secrets

Add these under **Project Settings > Edge Functions > Secrets**:

- `KOBO_API_URL=https://kf.kobotoolbox.org`
- `KOBO_ASSET_UID=aZtRgbTm7dRfYkvtwgj8ZW`
- `KOBO_API_TOKEN=<the token from your Kobo account>`

The Kobo token must have permission to read the asset and its submissions.

## Deploy

Deploy `supabase/functions/kobo-sync/index.ts` from Supabase Edge Functions.
For automatic syncing, create a schedule that invokes the function every 15 minutes.
The function can also be invoked manually from the Edge Functions dashboard.

## Reverse sync: Supabase to Kobo

Deploy `supabase/functions/kobo-push/index.ts` as the Edge Function `kobo-push`.

Add this secret:

- `KOBO_FORM_ID=diwan_hr_archive_2026_v4`

The reverse-sync queue is created by `supabase-migration.sql`.
Every inserted or updated non-sample record is added to `kobo_push_queue`.
Existing records are added to the queue by the migration.
