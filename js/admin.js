import { supabase } from "./supabase.js";

let currentUser = null;

// ========================================
// ADMIN INITIALISATION
// ========================================

async function initialiseAdmin() {

    try {

        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError || !authData.user) {
            window.location.replace("login.html");
            return;
        }

        currentUser = authData.user;

        // CHECK ADMIN ROLE FROM THE CORRECT TABLE
        const { data: roleData, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", currentUser.id)
            .maybeSingle();

        if (roleError) {

            console.error("Admin role verification error:", roleError);

            showMessage(
                "Unable to verify administrator permissions: " +
                roleError.message,
                "error"
            );

            return;
        }

        if (!roleData || roleData.role !== "admin") {

            alert("You are not authorised to access this portal.");

            await supabase.auth.signOut();

            window.location.replace("login.html");

            return;
        }

        console.log("Administrator verified successfully.");

        // LOAD ADMIN DASHBOARD
        loadStatistics();
        loadAnnouncements();
        loadOpportunities();

    } catch (error) {

        console.error("Admin initialisation error:", error);

        showMessage(
            "Unable to initialise the administrator portal. " +
            error.message,
            "error"
        );
    }
}


// ========================================
// DISPLAY MESSAGES
// ========================================

function showMessage(text, type = "") {

    const element = document.getElementById("admin-message");

    if (!element) return;

    element.textContent = text;
    element.className = "message " + type;
}


// ========================================
// LOAD DASHBOARD STATISTICS
// ========================================

async function loadStatistics() {

    const tables = [
        ["user_roles", "student-count", "student"],
        ["announcements", "announcement-count"],
        ["resources", "resource-count"],
        ["opportunities", "opportunity-count"]
    ];

    for (const [table, elementId, role] of tables) {

        let query = supabase
            .from(table)
            .select("*", {
                count: "exact",
                head: true
            });

        if (role) {
            query = query.eq("role", role);
        }

        const { count, error } = await query;

        const element = document.getElementById(elementId);

        if (element) {

            if (error) {

                console.error(
                    "Statistics error for " + table,
                    error
                );

                element.textContent = "—";

            } else {

                element.textContent = count ?? 0;
            }
        }
    }
}


// ========================================
// PUBLISH ANNOUNCEMENT
// ========================================

document.getElementById("announcement-form")
.addEventListener("submit", async (event) => {

    event.preventDefault();

    const title = document
        .getElementById("announcement-title")
        .value.trim();

    const body = document
        .getElementById("announcement-body")
        .value.trim();

    const audience = document
        .getElementById("announcement-audience")
        .value;

    const { error } = await supabase
        .from("announcements")
        .insert({
            title,
            body,
            audience,
            author_id: currentUser.id,
            is_published: true
        });

    if (error) {

        showMessage(error.message, "error");
        return;
    }

    event.target.reset();

    showMessage(
        "Announcement published successfully.",
        "success"
    );

    loadAnnouncements();
    loadStatistics();
});


// ========================================
// ADD OPPORTUNITY
// ========================================

document.getElementById("opportunity-form")
.addEventListener("submit", async (event) => {

    event.preventDefault();

    const title = document
        .getElementById("opportunity-title")
        .value.trim();

    const category = document
        .getElementById("opportunity-category")
        .value;

    const description = document
        .getElementById("opportunity-description")
        .value.trim();

    const applicationUrl = document
        .getElementById("opportunity-link")
        .value.trim();

    const { error } = await supabase
        .from("opportunities")
        .insert({
            title,
            category,
            description,
            application_url: applicationUrl || null,
            author_id: currentUser.id,
            is_published: true
        });

    if (error) {

        showMessage(error.message, "error");
        return;
    }

    event.target.reset();

    showMessage(
        "Opportunity added successfully.",
        "success"
    );

    loadOpportunities();
    loadStatistics();
});


// ========================================
// LOAD ANNOUNCEMENTS
// ========================================

async function loadAnnouncements() {

    const container = document.getElementById(
        "admin-announcements"
    );

    const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", {
            ascending: false
        });

    if (error) {

        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length
        ? data.map(item => `
            <div class="item-row">

                <h3>${escapeHTML(item.title)}</h3>

                <p>${escapeHTML(item.body)}</p>

                <button
                    class="danger-button"
                    data-delete-announcement="${item.id}">
                    Delete
                </button>

            </div>
        `).join("")
        : "No announcements yet.";

    container.querySelectorAll(
        "[data-delete-announcement]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            deleteAnnouncement(
                button.dataset.deleteAnnouncement
            );

        });
    });
}


// ========================================
// DELETE ANNOUNCEMENT
// ========================================

async function deleteAnnouncement(id) {

    if (!confirm("Delete this announcement?")) {
        return;
    }

    const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", id);

    if (error) {

        showMessage(error.message, "error");
        return;
    }

    showMessage(
        "Announcement deleted successfully.",
        "success"
    );

    loadAnnouncements();
    loadStatistics();
}


// ========================================
// LOAD OPPORTUNITIES
// ========================================

async function loadOpportunities() {

    const container = document.getElementById(
        "admin-opportunities"
    );

    const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .order("created_at", {
            ascending: false
        });

    if (error) {

        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length
        ? data.map(item => `
            <div class="item-row">

                <h3>${escapeHTML(item.title)}</h3>

                <p>
                    ${escapeHTML(item.category)}
                    — ${escapeHTML(item.description)}
                </p>

                <button
                    class="danger-button"
                    data-delete-opportunity="${item.id}">
                    Delete
                </button>

            </div>
        `).join("")
        : "No opportunities yet.";

    container.querySelectorAll(
        "[data-delete-opportunity]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            deleteOpportunity(
                button.dataset.deleteOpportunity
            );

        });
    });
}


// ========================================
// DELETE OPPORTUNITY
// ========================================

async function deleteOpportunity(id) {

    if (!confirm("Delete this opportunity?")) {
        return;
    }

    const { error } = await supabase
        .from("opportunities")
        .delete()
        .eq("id", id);

    if (error) {

        showMessage(error.message, "error");
        return;
    }

    showMessage(
        "Opportunity deleted successfully.",
        "success"
    );

    loadOpportunities();
    loadStatistics();
}


// ========================================
// SECURITY: ESCAPE HTML
// ========================================

function escapeHTML(value = "") {

    return String(value).replace(/[&<>"']/g, char => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[char]);
}


// ========================================
// LOGOUT
// ========================================

document.getElementById("logout-button")
.addEventListener("click", async () => {

    const { error } = await supabase.auth.signOut();

    if (error) {

        showMessage(error.message, "error");
        return;
    }

    window.location.replace("login.html");
});


// ========================================
// START ADMIN PORTAL
// ========================================

initialiseAdmin();