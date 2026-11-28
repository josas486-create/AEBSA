import { supabase } from "./supabase.js";

let currentUser;
let allResources = [];

async function initialiseStudent() {

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
        window.location.href = "login.html";
        return;
    }

    currentUser = authData.user;

    const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();

    if (!profile || profile.role !== "student") {
        alert("Access denied.");
        window.location.href = "login.html";
        return;
    }

    document.getElementById("user-name").textContent = profile.full_name;
    document.getElementById("student-level").textContent = profile.level + " Level";

    await loadAnnouncements();
    await loadResources();
    await loadOpportunities();
    await loadAttendance();
}

async function loadAnnouncements() {

    const container = document.getElementById("student-announcements");

    const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .eq("is_published", true)
        .in("audience", ["all", "students"])
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.body)}</p>
        </div>
    `).join("") : "No announcements available.";
}

async function loadResources() {

    const container = document.getElementById("student-resources");

    const { data, error } = await supabase
        .from("resources")
        .select("*, courses(course_code, course_title, level)")
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    allResources = data;
    displayResources(data);
}

function displayResources(resources) {

    const container = document.getElementById("student-resources");

    container.innerHTML = resources.length ? resources.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.resource_type)} — ${escapeHTML(item.courses?.course_code || "")}</p>
            <button class="btn btn-outline resource-download" data-resource="${item.id}">
                View / Download
            </button>
        </div>
    `).join("") : "No academic materials available.";

    container.querySelectorAll(".resource-download").forEach(button => {
        button.addEventListener("click", () => openResource(button.dataset.resource));
    });
}

async function openResource(id) {

    const resource = allResources.find(item => item.id === id);

    if (!resource) return;

    const { data, error } = await supabase.storage
        .from("academic-resources")
        .createSignedUrl(resource.file_path, 300);

    if (error) {
        alert(error.message);
        return;
    }

    window.open(data.signedUrl, "_blank", "noopener");
}

document.getElementById("resource-search").addEventListener("input", filterResources);
document.getElementById("resource-type-filter").addEventListener("change", filterResources);

function filterResources() {

    const search = document.getElementById("resource-search").value.toLowerCase();
    const type = document.getElementById("resource-type-filter").value;

    const filtered = allResources.filter(item => {

        const matchesSearch =
            item.title.toLowerCase().includes(search) ||
            item.courses?.course_code?.toLowerCase().includes(search);

        const matchesType = !type || item.resource_type === type;

        return matchesSearch && matchesType;
    });

    displayResources(filtered);
}

async function loadOpportunities() {

    const container = document.getElementById("student-opportunities");

    const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.category)} — ${escapeHTML(item.description)}</p>
            ${safeLink(item.application_url)}
        </div>
    `).join("") : "No opportunities available.";
}

async function loadAttendance() {

    const container = document.getElementById("student-attendance");

    const { data, error } = await supabase
        .from("attendance_records")
        .select("*, attendance_sessions(course_id, session_date, courses(course_code, course_title))")
        .eq("student_id", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    document.getElementById("attendance-count").textContent = data.length;

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.attendance_sessions?.courses?.course_code || "Course")}</h3>
            <p>${escapeHTML(item.attendance_sessions?.session_date || "")} — ${escapeHTML(item.status)}</p>
        </div>
    `).join("") : "No attendance records available.";
}

function safeLink(url) {

    if (!url) return "";

    try {
        const parsed = new URL(url);

        if (!["https:", "http:"].includes(parsed.protocol)) return "";

        return `<p><a href="${escapeHTML(parsed.href)}" target="_blank" rel="noopener noreferrer">View Opportunity →</a></p>`;
    } catch {
        return "";
    }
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

initialiseStudent();