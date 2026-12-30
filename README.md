# Rishtanama

A free, mobile-friendly Muslim matrimony website for religious, educated matches. Rishtanama ("the record of rishtas"; nama is Persian for a letter, book or record) runs on free plans: GitHub Pages for the pages and Supabase for accounts, data and photos.

## How it works

- Families create a free account, fill in a biodata form with a photo, and tick consent.
- The admin approves each profile before anyone sees it.
- Only people who have added their own biodata can browse. They see details and a blurred photo.
- A family sends an interest. Phone numbers and clear photos open only when the other family accepts, and only for members with the Aadhaar verified badge.
- Optional Aadhaar verified badge: the member uploads a masked Aadhaar (only the last 4 digits showing) and a selfie. Only the admin can open them, and both are deleted once checked. Only the last 4 digits are kept.
- Members can report and block. The admin sees reports and a log of opened numbers.
- Paid contact unlock is built but switched off (Admin > Settings).

## Files

| File | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js` | The website |
| `config.js` | Site name and the Supabase project URL and publishable key. Empty keys = demo mode (data stays in the browser) |
| `supabase/schema.sql` | Database tables, privacy rules and file storage |

The publishable key is meant to be public. The database's row-level security rules protect the data.

## Setup

1. Create a Supabase project. In SQL Editor, paste `supabase/schema.sql` and press Run.
2. In Authentication > Sign In / Providers > Email, turn off "Confirm email" (the free email sender only sends a few emails an hour).
3. Put the Project URL and publishable key in `config.js`.
4. Put the files in a public GitHub repository and turn on Settings > Pages > Deploy from branch > main.
5. Open the site, create your own account, then in SQL Editor run:
   `insert into public.admins (user_id) select id from auth.users where email = 'YOUR-EMAIL';`

## Privacy by design

- Contact details sit in a separate table. Another member can read them only through `get_contact()`, which checks that both sides accepted an interest, the viewer is approved and verified, and neither has blocked the other.
- Phone numbers, emails and links are refused in the public profile text.
- Photos and Aadhaar are in private storage. The blurred photo is made in the browser at upload, so the face can't be recovered from it.
- Exact date of birth is private; members see the age.
- Members can edit, hide or delete their profile at any time. Any edit sends the profile back for approval.
