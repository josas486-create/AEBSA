import { supabase } from "./supabase.js";

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");
const message = document.getElementById("auth-message");

function showMessage(text, type = "") {
    message.textContent = text;
    message.className = "message " + type;
}

loginTab.addEventListener("click", () => {
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

    showMessage("");
});

registerTab.addEventListener("click", () => {
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    registerTab.classList.add("active");
    loginTab.classList.remove("active");

    showMessage("");
});

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    showMessage("Signing in...");

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    await redirectUser(data.user.id);
});

registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    showMessage("Creating your account...");

    const fullName = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const matricNumber = document.getElementById("register-matric").value.trim();
    const level = document.getElementById("register-level").value;
    const password = document.getElementById("register-password").value;

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName,
                matric_number: matricNumber,
                level: level
            }
        }
    });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    if (data.session) {
        showMessage("Account created. Redirecting...", "success");
        await redirectUser(data.user.id);
    } else {
        showMessage(
            "Account created. Check your email to confirm your account before signing in.",
            "success"
        );
    }
});

async function redirectUser(userId) {

    const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

    if (error || !profile) {
        showMessage("Your profile could not be loaded. Contact the administrator.", "error");
        await supabase.auth.signOut();
        return;
    }

    const pages = {
        admin: "admin.html",
        lecturer: "lecturer.html",
        student: "student.html",
        course_rep: "course-rep.html"
    };

    window.location.href = pages[profile.role] || "student.html";
}