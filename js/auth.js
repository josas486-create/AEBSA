import { supabase } from "./supabase.js";

// PAGE ELEMENTS
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

const authMessage = document.getElementById("auth-message");

// CHECK REQUIRED ELEMENTS
if (
    !loginForm ||
    !registerForm ||
    !loginTab ||
    !registerTab ||
    !authMessage
) {
    console.error("Authentication page elements are missing.");

} else {

    // DISPLAY MESSAGE
    function showMessage(message, type = "error") {
        authMessage.textContent = message;
        authMessage.className = `message ${type}`;
    }

    // CLEAR MESSAGE
    function clearMessage() {
        authMessage.textContent = "";
        authMessage.className = "message";
    }

    // SWITCH TO LOGIN
    loginTab.addEventListener("click", () => {

        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");

        loginTab.classList.add("active");
        registerTab.classList.remove("active");

        clearMessage();
    });

    // SWITCH TO REGISTRATION
    registerTab.addEventListener("click", () => {

        registerForm.classList.remove("hidden");
        loginForm.classList.add("hidden");

        registerTab.classList.add("active");
        loginTab.classList.remove("active");

        clearMessage();
    });

    // GET USER ROLE
    async function getUserRole(userId) {

        const { data, error } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", userId)
            .maybeSingle();

        if (error) {

            console.error("SUPABASE ROLE ERROR:", error);

            throw new Error(
                "We could not access your account permissions. Please contact the administrator."
            );
        }

        if (!data) {

            console.error(
                "No role record found for user:",
                userId
            );

            throw new Error(
                "Your account has no assigned role. Please contact the administrator."
            );
        }

        return data.role;
    }

    // REDIRECT USER BASED ON ROLE
    async function redirectUser(user) {

        try {

            if (!user || !user.id) {
                throw new Error("Your login session could not be verified.");
            }

            const role = await getUserRole(user.id);

            console.log("Verified account role:", role);

            if (role === "admin") {

                showMessage(
                    "Administrator access confirmed. Redirecting...",
                    "success"
                );

                window.location.replace("admin.html");

            } else if (role === "executive") {

                showMessage(
                    "Executive access confirmed. Redirecting...",
                    "success"
                );

                window.location.replace("index.html");

            } else if (role === "student") {

                showMessage(
                    "Welcome! Redirecting to the Digital Hub...",
                    "success"
                );

                window.location.replace("index.html");

            } else {

                throw new Error(
                    "Your account has an invalid role. Contact the administrator."
                );
            }

        } catch (error) {

            console.error("ACCOUNT VERIFICATION FAILED:", error);

            showMessage(error.message);
        }
    }

    // LOGIN FUNCTION
    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearMessage();

        const email = document
            .getElementById("login-email")
            .value.trim();

        const password = document
            .getElementById("login-password")
            .value;

        const button = loginForm.querySelector(
            "button[type='submit']"
        );

        button.disabled = true;
        button.textContent = "Signing in...";

        try {

            const { data, error } = await supabase.auth
                .signInWithPassword({
                    email,
                    password
                });

            if (error) {
                throw error;
            }

            if (!data.user) {
                throw new Error(
                    "Login succeeded, but no user account was returned."
                );
            }

            await redirectUser(data.user);

        } catch (error) {

            console.error("LOGIN ERROR:", error);

            showMessage(
                error.message || "Unable to sign in. Please try again."
            );

        } finally {

            button.disabled = false;
            button.textContent = "Sign In";
        }
    });

    // REGISTRATION FUNCTION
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

        const button = registerForm.querySelector(
            "button[type='submit']"
        );

        if (
            !fullName ||
            !email ||
            !matricNumber ||
            !level ||
            !password
        ) {

            showMessage(
                "Please complete all registration fields."
            );

            return;
        }

        if (password.length < 8) {

            showMessage(
                "Your password must contain at least 8 characters."
            );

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

                    emailRedirectTo:
                        window.location.origin + "/login.html"
                }
            });

            if (error) {
                throw error;
            }

            registerForm.reset();

            if (data.session) {

                showMessage(
                    "Account created successfully. Please sign in.",
                    "success"
                );

            } else {

                showMessage(
                    "Registration successful! Check your email to confirm your account.",
                    "success"
                );
            }

        } catch (error) {

            console.error("REGISTRATION ERROR:", error);

            showMessage(
                error.message || "Registration failed. Please try again."
            );

        } finally {

            button.disabled = false;
            button.textContent = "Create Account";
        }
    });

    // CHECK EXISTING SESSION
    async function checkExistingSession() {

        try {

            const { data, error } = await supabase.auth.getSession();

            if (error) {
                throw error;
            }

            if (data.session) {

                await redirectUser(data.session.user);
            }

        } catch (error) {

            console.error("SESSION ERROR:", error);

            showMessage(
                "Unable to verify your session. Please sign in again."
            );
        }
    }

    // START AUTHENTICATION
    checkExistingSession();

}