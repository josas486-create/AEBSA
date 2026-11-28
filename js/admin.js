import { supabase } from "./supabase.js";

let currentUser = null;

const STORAGE_BUCKET = "aebsa-documents";
const MAX_FILE_SIZE = 10 * 1024 * 1024;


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

        const { data: roleData, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", currentUser.id)
            .maybeSingle();

        if (roleError) {
            throw new Error(
                "Unable to verify administrator permissions: " +
                roleError.message
            );
        }

        if (!roleData || roleData.role !== "admin") {

            alert("You are not authorised to access this portal.");

            window.location.replace("login.html");
            return;
        }

        console.log("Administrator verified successfully.");

        await loadStatistics();
        await loadAnnouncements();
        await loadOpportunities();
        await loadPastQuestions();
        await loadResources();

    } catch (error) {

        console.error("Admin initialisation error:", error);

        showMessage(error.message, "error");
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

    element.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}


// ========================================
// SAFE HTML DISPLAY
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
// FILE VALIDATION
// ========================================

function validatePDF(file) {

    if (!file) {
        throw new Error("Please select a PDF file.");
    }

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        throw new Error("Only PDF files are allowed.");
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error(
            "This PDF exceeds the 10 MB upload limit. " +
            "Please compress it before uploading."
        );
    }

    return true;
}


// ========================================
// CREATE SAFE FILE NAME
// ========================================

function createSafeFileName(fileName) {

    return fileName
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, "-");
}


// ========================================
// UPLOAD PDF TO SUPABASE
// ========================================

async function uploadPDF(file, folder) {

    validatePDF(file);

    const filePath =
        folder + "/" +
        Date.now() + "-" +
        createSafeFileName(file.name);

    const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, {
            contentType: "application/pdf",
            upsert: false
        });

    if (error) {
        throw new Error(
            "PDF upload failed: " + error.message
        );
    }

    return data.path;
}


// ========================================
// GET PUBLIC FILE LINK
// ========================================

function getPublicFileURL(filePath) {

    const { data } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(filePath);

    return data.publicUrl;
}


// ========================================
// DASHBOARD STATISTICS
// ========================================

async function loadStatistics() {

    const queries = [

        {
            table: "user_roles",
            element: "student-count",
            role: "student"
        },

        {
            table: "announcements",
            element: "announcement-count"
        },

        {
            table: "academic_resources",
            element: "resource-count"
        },

        {
            table: "opportunities",
            element: "opportunity-count"
        }

    ];

    for (const item of queries) {

        let query = supabase
            .from(item.table)
            .select("*", {
                count: "exact",
                head: true
            });

        if (item.role) {
            query = query.eq("role", item.role);
        }

        const { count, error } = await query;

        const element = document.getElementById(item.element);

        if (!element) continue;

        if (error) {

            console.error(
                "Statistics error:",
                item.table,
                error
            );

            element.textContent = "—";

        } else {

            element.textContent = count ?? 0;
        }
    }
}


// ========================================
// ANNOUNCEMENTS
// ========================================

document.getElementById("announcement-form")
.addEventListener("submit", async event => {

    event.preventDefault();

    if (!currentUser) return;

    const form = event.target;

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

    form.reset();

    showMessage(
        "Announcement published successfully.",
        "success"
    );

    await loadAnnouncements();
    await loadStatistics();
});


// ========================================
// LOAD ANNOUNCEMENTS
// ========================================

async function loadAnnouncements() {

    const container = document.getElementById(
        "admin-announcements"
    );

    if (!container) return;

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

                <small>
                    ${escapeHTML(item.audience || "Everyone")}
                </small>

                <button
                    class="danger-button"
                    data-delete-announcement="${item.id}">
                    Delete
                </button>

            </div>

        `).join("")

        : "<p>No announcements yet.</p>";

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

    if (!confirm("Are you sure you want to delete this announcement?")) {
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

    await loadAnnouncements();
    await loadStatistics();
}


// ========================================
// OPPORTUNITIES
// ========================================

document.getElementById("opportunity-form")
.addEventListener("submit", async event => {

    event.preventDefault();

    if (!currentUser) return;

    const form = event.target;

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

    form.reset();

    showMessage(
        "Opportunity added successfully.",
        "success"
    );

    await loadOpportunities();
    await loadStatistics();
});


// ========================================
// LOAD OPPORTUNITIES
// ========================================

async function loadOpportunities() {

    const container = document.getElementById(
        "admin-opportunities"
    );

    if (!container) return;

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

                ${
                    item.application_url
                    ? `<a href="${escapeHTML(item.application_url)}"
                         target="_blank"
                         rel="noopener noreferrer">
                         Application Link
                       </a>`
                    : ""
                }

                <button
                    class="danger-button"
                    data-delete-opportunity="${item.id}">
                    Delete
                </button>

            </div>

        `).join("")

        : "<p>No opportunities yet.</p>";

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

    await loadOpportunities();
    await loadStatistics();
}


// ========================================
// UPLOAD PAST QUESTIONS
// ========================================

document.getElementById("past-question-form")
.addEventListener("submit", async event => {

    event.preventDefault();

    if (!currentUser) return;

    const form = event.target;

    const courseCode = document
        .getElementById("pq-course-code")
        .value.trim();

    const courseTitle = document
        .getElementById("pq-course-title")
        .value.trim();

    const level = document
        .getElementById("pq-level")
        .value;

    const semester = document
        .getElementById("pq-semester")
        .value;

    const academicSession = document
        .getElementById("pq-session")
        .value.trim();

    const file = document
        .getElementById("pq-file")
        .files[0];

    try {

        validatePDF(file);

        showMessage("Uploading past question...", "success");

        const filePath = await uploadPDF(
            file,
            "past-questions"
        );

        const { error } = await supabase
            .from("past_questions")
            .insert({

                course_code: courseCode,
                course_title: courseTitle,
                level,
                semester,
                academic_session: academicSession,
                file_name: file.name,
                file_path: filePath,
                uploaded_by: currentUser.id

            });

        if (error) {

            await supabase.storage
                .from(STORAGE_BUCKET)
                .remove([filePath]);

            throw error;
        }

        form.reset();

        showMessage(
            "Past question uploaded successfully.",
            "success"
        );

        await loadPastQuestions();
        await loadStatistics();

    } catch (error) {

        console.error(error);

        showMessage(
            error.message || "Unable to upload past question.",
            "error"
        );
    }
});


// ========================================
// LOAD PAST QUESTIONS
// ========================================

async function loadPastQuestions() {

    const container = document.getElementById(
        "admin-past-questions"
    );

    if (!container) return;

    const { data, error } = await supabase
        .from("past_questions")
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

                <h3>
                    ${escapeHTML(item.course_code)}
                    — ${escapeHTML(item.course_title)}
                </h3>

                <p>
                    ${escapeHTML(item.level)} Level |
                    ${escapeHTML(item.semester)} |
                    ${escapeHTML(item.academic_session)}
                </p>

                <a
                    href="${escapeHTML(getPublicFileURL(item.file_path))}"
                    target="_blank"
                    rel="noopener noreferrer">
                    View PDF
                </a>

                <button
                    class="danger-button"
                    data-delete-past-question="${item.id}"
                    data-file-path="${escapeHTML(item.file_path)}">
                    Delete
                </button>

            </div>

        `).join("")

        : "<p>No past questions uploaded yet.</p>";

    container.querySelectorAll(
        "[data-delete-past-question]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            deletePastQuestion(
                button.dataset.deletePastQuestion,
                button.dataset.filePath
            );

        });
    });
}


// ========================================
// DELETE PAST QUESTION
// ========================================

async function deletePastQuestion(id, filePath) {

    if (!confirm("Delete this past question and its PDF?")) {
        return;
    }

    const { error: deleteError } = await supabase
        .from("past_questions")
        .delete()
        .eq("id", id);

    if (deleteError) {

        showMessage(deleteError.message, "error");
        return;
    }

    const { error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([filePath]);

    if (storageError) {

        showMessage(
            "Record deleted, but the PDF could not be removed: " +
            storageError.message,
            "error"
        );

    } else {

        showMessage(
            "Past question deleted successfully.",
            "success"
        );
    }

    await loadPastQuestions();
    await loadStatistics();
}


// ========================================
// UPLOAD ACADEMIC RESOURCES
// ========================================

document.getElementById("resource-form")
.addEventListener("submit", async event => {

    event.preventDefault();

    if (!currentUser) return;

    const form = event.target;

    const title = document
        .getElementById("resource-title")
        .value.trim();

    const description = document
        .getElementById("resource-description")
        .value.trim();

    const category = document
        .getElementById("resource-category")
        .value;

    const file = document
        .getElementById("resource-file")
        .files[0];

    try {

        validatePDF(file);

        showMessage("Uploading academic resource...", "success");

        const filePath = await uploadPDF(
            file,
            "academic-resources"
        );

        const { error } = await supabase
            .from("academic_resources")
            .insert({

                title,
                description,
                category,
                file_name: file.name,
                file_path: filePath,
                file_type: "application/pdf",
                uploaded_by: currentUser.id

            });

        if (error) {

            await supabase.storage
                .from(STORAGE_BUCKET)
                .remove([filePath]);

            throw error;
        }

        form.reset();

        showMessage(
            "Academic resource uploaded successfully.",
            "success"
        );

        await loadResources();
        await loadStatistics();

    } catch (error) {

        console.error(error);

        showMessage(
            error.message || "Unable to upload resource.",
            "error"
        );
    }
});


// ========================================
// LOAD ACADEMIC RESOURCES
// ========================================

async function loadResources() {

    const container = document.getElementById(
        "admin-resources"
    );

    if (!container) return;

    const { data, error } = await supabase
        .from("academic_resources")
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
                </p>

                <p>
                    ${escapeHTML(item.description || "")}
                </p>

                <a
                    href="${escapeHTML(getPublicFileURL(item.file_path))}"
                    target="_blank"
                    rel="noopener noreferrer">
                    View PDF
                </a>

                <button
                    class="danger-button"
                    data-delete-resource="${item.id}"
                    data-file-path="${escapeHTML(item.file_path)}">
                    Delete
                </button>

            </div>

        `).join("")

        : "<p>No academic resources uploaded yet.</p>";

    container.querySelectorAll(
        "[data-delete-resource]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            deleteResource(
                button.dataset.deleteResource,
                button.dataset.filePath
            );

        });
    });
}


// ========================================
// DELETE ACADEMIC RESOURCE
// ========================================

async function deleteResource(id, filePath) {

    if (!confirm("Delete this academic resource and its PDF?")) {
        return;
    }

    const { error: deleteError } = await supabase
        .from("academic_resources")
        .delete()
        .eq("id", id);

    if (deleteError) {

        showMessage(deleteError.message, "error");
        return;
    }

    const { error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([filePath]);

    if (storageError) {

        showMessage(
            "Record deleted, but the PDF could not be removed: " +
            storageError.message,
            "error"
        );

    } else {

        showMessage(
            "Academic resource deleted successfully.",
            "success"
        );
    }

    await loadResources();
    await loadStatistics();
}


// ========================================
// SIDEBAR NAVIGATION
// ========================================

const navigationLinks = document.querySelectorAll(
    ".admin-nav-link[href^='#']"
);

navigationLinks.forEach(link => {

    link.addEventListener("click", () => {

        navigationLinks.forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

    });

});


// ========================================
// LOGOUT
// ========================================

document.getElementById("logout-button")
.addEventListener("click", async () => {

    const confirmed = confirm(
        "Are you sure you want to sign out?"
    );

    if (!confirmed) return;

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