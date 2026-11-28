import { supabase } from "./supabase.js";

let currentUser;
let assignedCourses = [];

async function initialiseLecturer() {

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
        window.location.href = "login.html";
        return;
    }

    currentUser = authData.user;

    const { data: profile } = await supabase
        .from("profiles")
        .select("role, full_name")
        .eq("id", currentUser.id)
        .single();

    if (!profile || profile.role !== "lecturer") {
        alert("Access denied.");
        window.location.href = "login.html";
        return;
    }

    document.getElementById("user-name").textContent = profile.full_name;

    await loadCourses();
    await loadMaterials();
}

function showMessage(text, type = "") {
    const element = document.getElementById("lecturer-message");
    element.textContent = text;
    element.className = "message " + type;
}

async function loadCourses() {

    const { data, error } = await supabase
        .from("course_assignments")
        .select("course_id, courses(id, course_code, course_title, level)")
        .eq("user_id", currentUser.id)
        .eq("assignment_type", "lecturer");

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    assignedCourses = data.map(item => item.courses).filter(Boolean);

    const list = document.getElementById("lecturer-courses");

    list.innerHTML = assignedCourses.length
        ? assignedCourses.map(course => `
            <div class="item-row">
                <h3>${escapeHTML(course.course_code)} — ${escapeHTML(course.course_title)}</h3>
                <p>${course.level} Level</p>
            </div>
        `).join("")
        : "No courses have been assigned to you yet.";

    ["material-course", "notice-course"].forEach(id => {

        const select = document.getElementById(id);

        select.innerHTML = '<option value="">Select Course</option>' +
            assignedCourses.map(course => `
                <option value="${course.id}">
                    ${escapeHTML(course.course_code)} — ${escapeHTML(course.course_title)}
                </option>
            `).join("");
    });
}

document.getElementById("material-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const courseId = document.getElementById("material-course").value;
    const title = document.getElementById("material-title").value.trim();
    const type = document.getElementById("material-type").value;
    const file = document.getElementById("material-file").files[0];

    if (!file || file.size > 15 * 1024 * 1024) {
        showMessage("Choose a file smaller than 15 MB.", "error");
        return;
    }

    const allowed = ["pdf", "doc", "docx", "ppt", "pptx"];
    const extension = file.name.split(".").pop().toLowerCase();

    if (!allowed.includes(extension)) {
        showMessage("Unsupported file type.", "error");
        return;
    }

    showMessage("Uploading material...");

    const filePath = `${currentUser.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const { error: uploadError } = await supabase.storage
        .from("academic-resources")
        .upload(filePath, file);

    if (uploadError) {
        showMessage(uploadError.message, "error");
        return;
    }

    const { error } = await supabase.from("resources").insert({
        course_id: courseId,
        title,
        resource_type: type,
        file_path: filePath,
        uploaded_by: currentUser.id
    });

    if (error) {
        await supabase.storage.from("academic-resources").remove([filePath]);
        showMessage(error.message, "error");
        return;
    }

    event.target.reset();
    showMessage("Material uploaded successfully.", "success");
    loadMaterials();
});

document.getElementById("class-notice-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const courseId = document.getElementById("notice-course").value;
    const title = document.getElementById("notice-title").value.trim();
    const body = document.getElementById("notice-body").value.trim();

    const { error } = await supabase.from("announcements").insert({
        title,
        body,
        audience: "students",
        course_id: courseId,
        author_id: currentUser.id,
        is_published: true
    });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    event.target.reset();
    showMessage("Class notice published.", "success");
});

async function loadMaterials() {

    const container = document.getElementById("lecturer-materials");

    const { data, error } = await supabase
        .from("resources")
        .select("*, courses(course_code, course_title)")
        .eq("uploaded_by", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.resource_type)}</p>
            <button class="danger-button" data-delete-resource="${item.id}">Delete</button>
        </div>
    `).join("") : "You have not uploaded any materials.";

    container.querySelectorAll("[data-delete-resource]").forEach(button => {
        button.addEventListener("click", () => deleteMaterial(button.dataset.deleteResource));
    });
}

async function deleteMaterial(id) {

    if (!confirm("Delete this material?")) return;

    const { data: resource } = await supabase
        .from("resources")
        .select("file_path")
        .eq("id", id)
        .single();

    if (!resource) return;

    const { error } = await supabase.from("resources").delete().eq("id", id);

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    await supabase.storage.from("academic-resources").remove([resource.file_path]);

    showMessage("Material deleted.", "success");
    loadMaterials();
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

initialiseLecturer();