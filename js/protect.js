import { supabase } from "./supabase.js";

// Check whether the visitor is signed in
async function protectPage() {

    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        window.location.replace("login.html");
        return;
    }

}

// Run the protection check
protectPage();