import { supabase } from "./supabase.js";

let currentUser;

async function initialiseAdmin() {

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
        window.location.href = "login.html";
        return;
    }

    currentUser = authData.user;

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();

    if (!profile || profile.role !== "admin") {
        alert("You are not authorised to access this portal.");
        window.location.href = "login.html";
        return;
    }

    loadStatistics();
    loadAnnouncements();
    loadOpportunities();
}

function showMessage(text, type = "") {
    const element = document.getElementById("admin-message");
    element.textContent = text;
    element.className = "message " + type;
}

async function loadStatistics() {

    const tables = [
        ["profiles", "student-count", { role: "student" }],
        ["announcements", "announcement-count"],
        ["resources", "resource-count"],
        ["opportunities", "opportunity-count"]
    ];

    for (const [table, elementId, filter] of tables) {

        let query = supabase.from(table).select("*", { count: "exact", head: true });

        if (filter) {
            query = query.eq("role", filter.role);
        }

        const { count } = await query;

        document.getElementById(elementId).textContent = count ?? 0;
    }
}

document.getElementById("announcement-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const title = document.getElementById("announcement-title").value.trim();
    const body = document.getElementById("announcement-body").value.trim();
    const audience = document.getElementById("announcement-audience").value;

    const { error } = await supabase.from("announcements").insert({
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
    showMessage("Announcement published successfully.", "success");
    loadAnnouncements();
    loadStatistics();
});

document.getElementById("opportunity-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const title = document.getElementById("opportunity-title").value.trim();
    const category = document.getElementById("opportunity-category").value;
    const description = document.getElementById("opportunity-description").value.trim();
    const applicationUrl = document.getElementById("opportunity-link").value.trim();

    const { error } = await supabase.from("opportunities").insert({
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
    showMessage("Opportunity added successfully.", "success");
    loadOpportunities();
    loadStatistics();
});

async function loadAnnouncements() {

    const container = document.getElementById("admin-announcements");

    const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.body)}</p>
            <button class="danger-button" data-delete-announcement="${item.id}">Delete</button>
        </div>
    `).join("") : "No announcements yet.";

    container.querySelectorAll("[data-delete-announcement]").forEach(button => {
        button.addEventListener("click", () => deleteAnnouncement(button.dataset.deleteAnnouncement));
    });
}

async function deleteAnnouncement(id) {

    if (!confirm("Delete this announcement?")) return;

    const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", id);

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    showMessage("Announcement deleted.", "success");
    loadAnnouncements();
    loadStatistics();
}

async function loadOpportunities() {

    const container = document.getElementById("admin-opportunities");

    const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.category)} — ${escapeHTML(item.description)}</p>
            <button class="danger-button" data-delete-opportunity="${item.id}">Delete</button>
        </div>
    `).join("") : "No opportunities yet.";

    container.querySelectorAll("[data-delete-opportunity]").forEach(button => {
        button.addEventListener("click", () => deleteOpportunity(button.dataset.deleteOpportunity));
    });
}

async function deleteOpportunity(id) {

    if (!confirm("Delete this opportunity?")) return;

    const { error } = await supabase
        .from("opportunities")
        .delete()
        .eq("id", id);

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    showMessage("Opportunity deleted.", "success");
    loadOpportunities();
    loadStatistics();
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

document.getElementById("logout-button").addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.href = "login.html";
});

initialiseAdmin();