import { supabase } from "./supabase.js";

let currentUser;
let assignedCourses = [];

async function initialiseRep() {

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

    if (!profile || profile.role !== "course_rep") {
        alert("Access denied.");
        window.location.href = "login.html";
        return;
    }

    await loadCourses();
    await loadSessions();
}

function showMessage(text, type = "") {
    const element = document.getElementById("rep-message");
    element.textContent = text;
    element.className = "message " + type;
}

async function loadCourses() {

    const { data, error } = await supabase
        .from("course_assignments")
        .select("course_id, courses(id, course_code, course_title, level)")
        .eq("user_id", currentUser.id)
        .eq("assignment_type", "course_rep");

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    assignedCourses = data.map(item => item.courses).filter(Boolean);

    document.getElementById("rep-courses").innerHTML =
        assignedCourses.length ? assignedCourses.map(course => `
            <div class="item-row">
                <h3>${escapeHTML(course.course_code)} — ${escapeHTML(course.course_title)}</h3>
                <p>${course.level} Level</p>
            </div>
        `).join("") : "No courses assigned.";

    document.getElementById("attendance-course").innerHTML =
        '<option value="">Select Course</option>' +
        assignedCourses.map(course => `
            <option value="${course.id}">
                ${escapeHTML(course.course_code)}
            </option>
        `).join("");
}

document.getElementById("attendance-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const courseId = document.getElementById("attendance-course").value;
    const date = document.getElementById("attendance-date").value;
    const start = document.getElementById("attendance-start").value;
    const end = document.getElementById("attendance-end").value;

    if (new Date(end) <= new Date(start)) {
        showMessage("The end time must be after the start time.", "error");
        return;
    }

    const { error } = await supabase.from("attendance_sessions").insert({
        course_id: courseId,
        session_date: date,
        starts_at: new Date(start).toISOString(),
        ends_at: new Date(end).toISOString(),
        created_by: currentUser.id,
        is_open: true
    });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    event.target.reset();

    showMessage("Attendance session created.", "success");

    loadSessions();
});

async function loadSessions() {

    const container = document.getElementById("rep-sessions");

    const { data, error } = await supabase
        .from("attendance_sessions")
        .select("*, courses(course_code, course_title)")
        .eq("created_by", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = error.message;
        return;
    }

    container.innerHTML = data.length ? data.map(item => `
        <div class="item-row">
            <h3>${escapeHTML(item.courses?.course_code || "Course")}</h3>
            <p>${escapeHTML(item.session_date)} — ${item.is_open ? "Open" : "Closed"}</p>
            <button class="danger-button" data-close-session="${item.id}">Close Session</button>
        </div>
    `).join("") : "No attendance sessions yet.";

    const select = document.getElementById("session-select");

    select.innerHTML = '<option value="">Select Session</option>' +
        data.filter(item => item.is_open).map(item => `
            <option value="${item.id}">
                ${escapeHTML(item.courses?.course_code || "Course")} — ${item.session_date}
            </option>
        `).join("");

    container.querySelectorAll("[data-close-session]").forEach(button => {
        button.addEventListener("click", () => closeSession(button.dataset.closeSession));
    });
}

async function closeSession(id) {

    if (!confirm("Close this attendance session?")) return;

    const { error } = await supabase
        .from("attendance_sessions")
        .update({ is_open: false })
        .eq("id", id);

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    showMessage("Attendance session closed.", "success");
    loadSessions();
}

document.getElementById("manual-attendance-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const sessionId = document.getElementById("session-select").value;
    const email = document.getElementById("student-email").value.trim();

    const { data: student, error: studentError } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email)
        .eq("role", "student")
        .single();

    if (studentError || !student) {
        showMessage("Student not found.", "error");
        return;
    }

    const { error } = await supabase.from("attendance_records").insert({
        session_id: sessionId,
        student_id: student.id,
        status: "present",
        marked_by: currentUser.id
    });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    event.target.reset();
    showMessage("Attendance recorded successfully.", "success");
});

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

initialiseRep();