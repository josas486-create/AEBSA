import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Replace these with your actual Supabase project details.
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";

const SUPABASE_ANON_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);