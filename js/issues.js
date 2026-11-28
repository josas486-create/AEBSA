import { supabase } from "./supabase.js";

const issueForm = document.getElementById("issue-form");
const issueMessage = document.getElementById("issue-message");

function showMessage(message, success = true) {
    issueMessage.textContent = message;
    issueMessage.style.display = "block";
    issueMessage.style.background = success ? "#E5F5ED" : "#FFF0F0";
    issueMessage.style.color = success ? "#16845B" : "#C74747";

    issueMessage.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

issueForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const submitButton = issueForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        // Check that the student is logged in
        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError || !authData.user) {
            throw new Error("Please sign in before submitting an issue.");
        }

        const user = authData.user;

        // Collect the form information
        const category = document.getElementById(
            "issue-category"
        ).value;

        const subject = document.getElementById(
            "issue-subject"
        ).value.trim();

        const description = document.getElementById(
            "issue-description"
        ).value.trim();

        const isAnonymous = document.getElementById(
            "issue-anonymous"
        ).checked;

        if (!category || !subject || !description) {
            throw new Error("Please complete all required fields.");
        }

        // Generate a unique complaint reference
        const referenceNumber =
            "AEBSA-" +
            new Date().getFullYear() +
            "-" +
            crypto.randomUUID().slice(0, 8).toUpperCase();

        // Save the complaint in Supabase
        const { error } = await supabase
            .from("student_issues")
            .insert([{
                reference_number: referenceNumber,
                user_id: user.id,
                student_name: null,
                matric_number: null,
                is_anonymous: isAnonymous,
                category: category,
                subject: subject,
                description: description,
                status: "Pending"
            }]);

        if (error) {
            throw error;
        }

        // Clear the form after successful submission
        issueForm.reset();

        showMessage(
            "Your report has been submitted successfully! Reference number: " +
            referenceNumber,
            true
        );

    } catch (error) {
        console.error("Issue submission error:", error);

        showMessage(
            error.message || "Unable to submit your report. Please try again.",
            false
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Report →";
    }
});