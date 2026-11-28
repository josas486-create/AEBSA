import { supabase } from "./supabase.js";

const seminarForm = document.getElementById("seminar-form");
const seminarList = document.getElementById("admin-seminars");
const adminMessage = document.getElementById("admin-message");


// DISPLAY MESSAGES

function showMessage(message, success = true) {
    adminMessage.textContent = message;

    adminMessage.style.display = "block";
    adminMessage.style.padding = "12px";
    adminMessage.style.borderRadius = "8px";
    adminMessage.style.marginTop = "15px";

    adminMessage.style.background = success
        ? "#E5F5ED"
        : "#FFF0F0";

    adminMessage.style.color = success
        ? "#16845B"
        : "#C74747";

    setTimeout(() => {
        adminMessage.textContent = "";
        adminMessage.style.display = "none";
    }, 5000);
}


// PROTECT HTML OUTPUT

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// LOAD SEMINAR TOPICS

async function loadSeminars() {

    seminarList.innerHTML = "<p>Loading seminar topics...</p>";

    const { data, error } = await supabase
        .from("seminar_topics")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        seminarList.innerHTML =
            "<p>Unable to load seminar topics.</p>";

        console.error(error);
        return;
    }

    if (!data || data.length === 0) {
        seminarList.innerHTML = `
            <p style="color:#718096;font-size:13px;">
                No seminar topics have been added yet.
            </p>
        `;

        return;
    }

    seminarList.innerHTML = data.map(topic => {

        const documentLink = topic.document_url
            ? `
                <a
                    href="${escapeHTML(topic.document_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="color:#087E8C;font-size:12px;font-weight:700;"
                >
                    View Seminar Document ↗
                </a>
            `
            : "";

        return `
            <article class="item-row">

                <div style="flex:1;">

                    <h3>
                        ${escapeHTML(topic.topic_title)}
                    </h3>

                    <p>
                        <strong>Student:</strong>
                        ${escapeHTML(topic.student_name)}
                    </p>

                    <p>
                        <strong>Matric Number:</strong>
                        ${escapeHTML(topic.matric_number || "Not provided")}
                    </p>

                    <p>
                        <strong>Level:</strong>
                        ${escapeHTML(topic.level)}
                    </p>

                    <p>
                        <strong>Specialisation:</strong>
                        ${escapeHTML(topic.specialization)}
                    </p>

                    <p>
                        <strong>Supervisor:</strong>
                        ${escapeHTML(topic.supervisor || "Not provided")}
                    </p>

                    <p>
                        <strong>Session:</strong>
                        ${escapeHTML(topic.academic_session)}
                    </p>

                    <p>
                        <strong>Status:</strong>
                        ${escapeHTML(topic.status)}
                    </p>

                    ${
                        topic.abstract
                            ? `
                                <p style="margin-top:8px;">
                                    ${escapeHTML(topic.abstract)}
                                </p>
                            `
                            : ""
                    }

                    <div style="margin-top:10px;">
                        ${documentLink}
                    </div>

                </div>

                <button
                    type="button"
                    class="danger-button delete-seminar"
                    data-id="${escapeHTML(topic.id)}"
                >
                    Delete
                </button>

            </article>
        `;

    }).join("");

}


// ADD A SEMINAR TOPIC

seminarForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const submitButton = seminarForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Publishing...";

    try {

        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError || !authData.user) {
            throw new Error("Please sign in again.");
        }

        const seminarData = {

            topic_title: document
                .getElementById("seminar-title")
                .value.trim(),

            student_name: document
                .getElementById("seminar-student")
                .value.trim(),

            matric_number: document
                .getElementById("seminar-matric")
                .value.trim() || null,

            level: document
                .getElementById("seminar-level")
                .value,

            specialization: document
                .getElementById("seminar-specialization")
                .value,

            supervisor: document
                .getElementById("seminar-supervisor")
                .value.trim() || null,

            academic_session: document
                .getElementById("seminar-session")
                .value.trim(),

            status: document
                .getElementById("seminar-status")
                .value,

            abstract: document
                .getElementById("seminar-abstract")
                .value.trim() || null,

            document_url: document
                .getElementById("seminar-document")
                .value.trim() || null,

            created_by: authData.user.id

        };


        if (!seminarData.topic_title ||
            !seminarData.student_name ||
            !seminarData.level ||
            !seminarData.specialization ||
            !seminarData.academic_session) {

            throw new Error("Please complete all required fields.");

        }


        const { error } = await supabase
            .from("seminar_topics")
            .insert([seminarData]);

        if (error) {
            throw error;
        }

        seminarForm.reset();

        showMessage("Seminar topic published successfully!");

        await loadSeminars();

    } catch (error) {

        console.error(error);

        showMessage(
            error.message || "Unable to publish seminar topic.",
            false
        );

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Add Seminar Topic →";

    }

});


// DELETE A SEMINAR TOPIC

seminarList.addEventListener("click", async function(event) {

    const deleteButton = event.target.closest(".delete-seminar");

    if (!deleteButton) {
        return;
    }

    const topicId = deleteButton.dataset.id;

    const confirmed = confirm(
        "Are you sure you want to delete this seminar topic?"
    );

    if (!confirmed) {
        return;
    }

    deleteButton.disabled = true;
    deleteButton.textContent = "Deleting...";

    const { error } = await supabase
        .from("seminar_topics")
        .delete()
        .eq("id", topicId);

    if (error) {

        console.error(error);

        showMessage(
            "Unable to delete seminar topic.",
            false
        );

        deleteButton.disabled = false;
        deleteButton.textContent = "Delete";

        return;
    }

    showMessage("Seminar topic deleted successfully!");

    await loadSeminars();

});


// INITIALISE

loadSeminars();