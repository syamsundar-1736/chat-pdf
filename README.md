# Chat with PDF - setup
1. Create a Supabase project (a new one is simplest).
2. SQL Editor: run all of `supabase/schema.sql`.
3. Edge Functions: create `pdf-chat`, paste `supabase/functions/pdf-chat/index.ts`, deploy.
4. Edge Functions > Secrets: add `GEMINI_API_KEY` (from https://aistudio.google.com).
5. Put your Project URL and anon/publishable key in `config.js`.
6. In this folder run `python -m http.server 5500`, open http://localhost:5500
7. Sign up, log in, Upload PDF, then Chat.

Email confirmation: set Authentication > URL Configuration > Site URL to http://localhost:5500

Notes: the PDF file itself is not stored, only its text. Scanned PDFs are not supported.
Large uploads can hit Gemini usage limits.
401 before the function runs: turn off "Verify JWT" (the code checks login itself).
