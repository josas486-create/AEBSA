import { supabase } from "./supabase.js";

// GET PAGE ELEMENTS
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

const authMessage = document.getElementById("auth-message");

// DISPLAY MESSAGES
function showMessage(message, type = "error") {
    authMessage.textContent = message;
    authMessage.className = `message ${type}`;
}

// CLEAR MESSAGES
function clearMessage() {
    authMessage.textContent = "";
    authMessage.className = "message";
}

// SWITCH BETWEEN LOGIN AND REGISTRATION
loginTab.addEventListener("click", () => {
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

    clearMessage();
});

registerTab.addEventListener("click", () => {
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    registerTab.classList.add("active");
    loginTab.classList.remove("active");

    clearMessage();
});


// CHECK USER ROLE
async function getUserRole(userId) {

    const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .single();

    if (error) {
        console.error("Role verification error:", error);
        return null;
    }

    return data.role;
}


// REDIRECT USERS BASED ON THEIR ROLE
async function redirectUser(user) {

    const role = await getUserRole(user.id);

    if (!role) {
        showMessage(
            "Your account role could not be verified. Please contact the administrator."
        );

        await supabase.auth.signOut();
        return;
    }

    if (role === "admin") {

        showMessage("Administrator login successful!", "success");

        setTimeout(() => {
            window.location.href = "admin.html";
        }, 800);

    } else if (role === "executive") {

        showMessage("Executive login successful!", "success");

        setTimeout(() => {
            window.location.href = "index.html";
        }, 800);

    } else if (role === "student") {

        showMessage("Welcome back!", "success");

        setTimeout(() => {
            window.location.href = "index.html";
        }, 800);

    } else {

        showMessage("Your account has an invalid role.");
        await supabase.auth.signOut();
    }
}


// LOGIN FUNCTION
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    clearMessage();

    const email = document.getElementById("login-email").value.trim();

    const password = document.getElementById("login-password").value;

    const button = loginForm.querySelector("button[type='submit']");

    button.disabled = true;
    button.textContent = "Signing in...";

    try {

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            throw error;
        }

        await redirectUser(data.user);

    } catch (error) {

        showMessage(error.message || "Unable to sign in.");

    } finally {

        button.disabled = false;
        button.textContent = "Sign In";
    }
});


// STUDENT REGISTRATION FUNCTION
registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    clearMessage();

    const fullName = document
        .getElementById("register-name")
        .value.trim();

    const email = document
        .getElementById("register-email")
        .value.trim();

    const matricNumber = document
        .getElementById("register-matric")
        .value.trim();

    const level = document
        .getElementById("register-level")
        .value;

    const password = document
        .getElementById("register-password")
        .value;

    const button = registerForm.querySelector("button[type='submit']");

    if (!fullName || !email || !matricNumber || !level || !password) {

        showMessage("Please complete all registration fields.");
        return;
    }

    if (password.length < 8) {

        showMessage("Your password must contain at least 8 characters.");
        return;
    }

    button.disabled = true;
    button.textContent = "Creating account...";

    try {

        const { data, error } = await supabase.auth.signUp({

            email: email,

            password: password,

            options: {

                data: {
                    full_name: fullName,
                    matric_number: matricNumber,
                    level: level
                },

                emailRedirectTo: window.location.origin + "/login.html"
            }

        });

        if (error) {
            throw error;
        }

        if (data.session) {

            showMessage(
                "Account created successfully! You can now sign in.",
                "success"
            );

        } else {

            showMessage(
                "Registration successful! Please check your email to confirm your account.",
                "success"
            );
        }

        registerForm.reset();

    } catch (error) {

        showMessage(error.message || "Registration failed.");

    } finally {

        button.disabled = false;
        button.textContent = "Create Account";
    }
});


// CHECK EXISTING LOGIN SESSION
async function checkExistingSession() {

    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Session error:", error);
        return;
    }

    if (data.session) {

        await redirectUser(data.session.user);

    }
}


// INITIALISE AUTHENTICATION
checkExistingSession();