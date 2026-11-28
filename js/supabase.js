import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://pdlspkooyuauixenjlqp.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_GP7e-VAz2M14o2VMTbLzJg_ksxF5mg-";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);