# Deploy guide: from errors to a live link

## Part 1: Fix the two errors (Supabase setup)

### A. "Could not find the table 'public.documents'"
1. Open https://supabase.com/dashboard and pick the SAME project whose URL is in config.js.
2. Left menu > SQL Editor > New query.
3. Paste ALL of `supabase/schema.sql` and click Run. It must say "Success".
4. Check: Table Editor should now show `documents` and `chunks`.
(If it errors on "vector", go to Database > Extensions, enable `vector`, run again.)

### B. "Failed to send a request to the Edge Function"
1. Left menu > Edge Functions > Deploy a new function > Via Editor.
2. Name it exactly: `pdf-chat`
3. Paste all of `supabase/functions/pdf-chat/index.ts` and click Deploy.
4. Open the function > Details/Settings and turn OFF "Verify JWT"
   (the code checks the login itself).
5. Edge Functions > Secrets > add `GEMINI_API_KEY` = your key from https://aistudio.google.com/apikey
6. Refresh the app and upload again.

Still failing? Edge Functions > pdf-chat > Logs shows the real reason
(e.g. Gemini key wrong, quota exceeded).

## Part 2: Get a live link (free, no server needed)
The app is plain static files, so any static host works. Easiest: Netlify Drop.

### Option 1: Netlify Drop (about 1 minute, no account tools needed)
1. Go to https://app.netlify.com/drop (sign up free).
2. Drag the whole `chat-with-pdf` folder onto the page.
3. You get a link like https://random-name.netlify.app. Rename it in Site settings.

### Option 2: GitHub Pages
1. Create a GitHub repo and upload the folder contents (index.html at the repo root).
2. Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Live at https://YOUR-USERNAME.github.io/REPO-NAME/

### Option 3: Vercel or Cloudflare Pages
Import the GitHub repo, framework "Other", no build command, output directory `.`

## Part 3: After you have the live link (important)
1. Supabase > Authentication > URL Configuration:
   - Site URL: your live link (e.g. https://random-name.netlify.app)
   - Redirect URLs: add the same link (and http://localhost:5500 for local testing)
   Without this, the sign-up confirmation email points to localhost.
2. Keep only the anon/publishable key in config.js. Never put the service_role key
   or GEMINI_API_KEY in any file that gets uploaded.
3. Redeploy (drag the folder again on Netlify) whenever you change files.

## Quick checklist
- [ ] schema.sql ran successfully
- [ ] function named `pdf-chat` deployed, Verify JWT off
- [ ] GEMINI_API_KEY secret added
- [ ] config.js has real URL + anon key
- [ ] Site URL set to the live link
