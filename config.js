// Paste your values from Supabase > Project Settings > API
const SUPABASE_URL = "https://sggknqdahfjqdelzbkvc.supabase.co";
const SUPABASE_KEY = "sb_publishable_a8deaNHFGEGdV3FAqdXRFQ_lXZxkhzr"; // anon/publishable key only
const CONFIGURED = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL) && !SUPABASE_URL.includes("YOUR-PROJECT") && !SUPABASE_KEY.includes("YOUR-ANON-KEY");
const db = supabase.createClient(
  CONFIGURED ? SUPABASE_URL : "https://placeholder.supabase.co",
  CONFIGURED ? SUPABASE_KEY : "placeholder"
);
