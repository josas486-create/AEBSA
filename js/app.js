// AEBSA Digital Hub
// Front-end demonstration only.
// Real accounts and attendance require a secure backend.


// SAMPLE ANNOUNCEMENTS

const announcements = [

    {
        category: "academic",
        label: "Academic",
        date: "27 Nov 2026",
        title: "Seminar Preparation Reminder",
        body: "Students preparing departmental seminars should confirm their topics and meet their assigned supervisors."
    },

    {
        category: "aebsa",
        label: "AEBSA",
        date: "25 Nov 2026",
        title: "AEBSA General Update",
        body: "Please follow official AEBSA communication channels for updates on upcoming activities."
    },

    {
        category: "events",
        label: "Events",
        date: "22 Nov 2026",
        title: "Departmental Academic Engagement",
        body: "Further information about upcoming departmental academic activities will be shared."
    },

    {
        category: "academic",
        label: "Academic",
        date: "19 Nov 2026",
        title: "Past Question Contributions",
        body: "Students with previous examination papers are encouraged to submit clear copies for review."
    }

];


// SAMPLE COURSES

const courses = [

    {
        code: "AEB 201",
        title: "Introduction to Animal Biology",
        level: "200",
        semester: "First",
        type: "objective",
        papers: 2
    },

    {
        code: "AEB 202",
        title: "Principles of Ecology",
        level: "200",
        semester: "Second",
        type: "objective",
        papers: 1
    },

    {
        code: "AEB 301",
        title: "Animal Physiology",
        level: "300",
        semester: "First",
        type: "theory",
        papers: 2
    },

    {
        code: "AEB 401",
        title: "Environmental Biology",
        level: "400",
        semester: "First",
        type: "theory",
        papers: 1
    },

    {
        code: "AEB 102",
        title: "Foundations of Biology",
        level: "100",
        semester: "Second",
        type: "objective",
        papers: 1
    },

    {
        code: "AEB 302",
        title: "Applied Entomology",
        level: "300",
        semester: "Second",
        type: "theory",
        papers: 0
    }

];


// SAMPLE ATTENDANCE

const sessions = [

    {
        course: "AEB 201",
        title: "Introduction to Animal Biology",
        when: "Today · 10:00 AM",
        status: "Open"
    },

    {
        course: "AEB 202",
        title: "Principles of Ecology",
        when: "Today · 1:00 PM",
        status: "Upcoming"
    }

];


// SELECT HTML ELEMENTS

const $ = (selector) => document.querySelector(selector);


// PAGE NAVIGATION

function showPage(name) {

    document.querySelectorAll(".page").forEach(page => {

        page.classList.toggle(
            "active",
            page.id === `page-${name}`
        );

    });

    document.querySelectorAll(".nav-link").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.page === name
        );

    });

    document.querySelector("#sidebar").classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// NAVIGATION BUTTONS

document.querySelectorAll("[data-page]").forEach(button => {

    button.addEventListener("click", () => {

        showPage(button.dataset.page);

    });

});


document.querySelectorAll("[data-go]").forEach(button => {

    button.addEventListener("click", () => {

        showPage(button.dataset.go);

    });

});


// MOBILE MENU

$("#menuToggle").addEventListener("click", () => {

    $("#sidebar").classList.toggle("open");

});


// ANNOUNCEMENTS

function renderAnnouncements(target, items) {

    const element = $(target);

    if (!items.length) {

        element.innerHTML =
            '<div class="empty-state">No announcements found.</div>';

        return;

    }

    element.innerHTML = items.map(item => `

        <article class="${target === "#homeAnnouncements"
            ? "announcement-item"
            : "announcement-card"}">

            <span class="tag">${item.label}</span>

            <h3>${item.title}</h3>

            <p>${item.body}</p>

            <span class="announcement-meta">
                ${item.date}
            </span>

        </article>

    `).join("");

}


function filterAnnouncements() {

    const term =
        ($("#announcementSearch")?.value || "").toLowerCase();

    const category =
        $("#announcementFilter")?.value || "all";

    const filtered = announcements.filter(item => {

        const matchesCategory =
            category === "all" || item.category === category;

        const matchesSearch =
            `${item.title} ${item.body}`
                .toLowerCase()
                .includes(term);

        return matchesCategory && matchesSearch;

    });

    renderAnnouncements("#allAnnouncements", filtered);

}


// COURSE FILTERING

function renderCourses() {

    const term =
        $("#questionSearch").value.toLowerCase();

    const level =
        $("#levelFilter").value;

    const semester =
        $("#semesterFilter").value;

    const filtered = courses.filter(course => {

        const matchesLevel =
            level === "all" || course.level === level;

        const matchesSemester =
            semester === "all" || course.semester === semester;

        const matchesSearch =
            `${course.code} ${course.title}`
                .toLowerCase()
                .includes(term);

        return matchesLevel && matchesSemester && matchesSearch;

    });


    if (!filtered.length) {

        $("#questionCourses").innerHTML =
            '<div class="empty-state">No courses found.</div>';

        return;

    }


    $("#questionCourses").innerHTML = filtered.map(course => `

        <article class="course-card">

            <span class="course-code">
                ${course.code}
            </span>

            <h3>${course.title}</h3>

            <p>
                ${course.level} Level · ${course.semester} Semester
            </p>

            <p>
                ${course.papers} sample paper(s)
            </p>

            <button
                class="small-button"
                data-practise="${course.code}">

                Open Practice →

            </button>

        </article>

    `).join("");


    document.querySelectorAll("[data-practise]").forEach(button => {

        button.addEventListener("click", () => {

            alert(
                `Practice for ${button.dataset.practise} will be available after verified questions are added.`
            );

        });

    });

}


// ATTENDANCE

function renderSessions() {

    $("#attendanceSessions").innerHTML = sessions.map(session => `

        <div class="session-card">

            <div>

                <strong>
                    ${session.course} · ${session.title}
                </strong>

                <small>
                    ${session.when} · ${session.status}
                </small>

            </div>

            <button
                class="small-button"
                data-checkin="${session.course}"
                ${session.status !== "Open" ? "disabled" : ""}>

                Check In

            </button>

        </div>

    `).join("");


    document.querySelectorAll("[data-checkin]").forEach(button => {

        button.addEventListener("click", () => {

            alert(
                "Live attendance will be connected after secure student login and authorised course representative permissions are configured."
            );

        });

    });

}


// SAMPLE PDF AND RESOURCE CATALOGUE

const resources = [

    {
        type: "past-question",
        label: "Past Question",
        code: "AEB 201",
        title: "AEB 201 Past Questions",
        level: "200 Level",
        semester: "First Semester",
        session: "2023/2024",
        file: "resources/past-questions/AEB-201-2023-2024.pdf"
    },

    {
        type: "past-question",
        label: "Past Question",
        code: "AEB 301",
        title: "AEB 301 Past Questions",
        level: "300 Level",
        semester: "Second Semester",
        session: "2022/2023",
        file: "resources/past-questions/AEB-301-2022-2023.pdf"
    },

    {
        type: "lecture-note",
        label: "Lecture Note",
        code: "AEB 401",
        title: "AEB 401 Lecture Notes",
        level: "400 Level",
        semester: "First Semester",
        session: "2026/2027",
        file: "resources/lecture-notes/AEB-401-lecture-notes.pdf"
    },

    {
        type: "practical",
        label: "Practical Guide",
        code: "AEB",
        title: "Departmental Practical Guide",
        level: "All Levels",
        semester: "All Semesters",
        session: "Current",
        file: "resources/forms/AEB-practical-guide.pdf"
    },

    {
        type: "form",
        label: "Form / Document",
        code: "AEBSA",
        title: "AEBSA Student Information Form",
        level: "All Levels",
        semester: "All Semesters",
        session: "Current",
        file: "resources/forms/AEBSA-student-form.pdf"
    },

    {
        type: "seminar",
        label: "Seminar / SIWES",
        code: "AEB",
        title: "Seminar and SIWES Guidelines",
        level: "300–400 Level",
        semester: "All Semesters",
        session: "Current",
        file: "resources/seminar-project-siwes/seminar-siwes-guidelines.pdf"
    }

];


// DISPLAY RESOURCES

function renderResources() {

    const container =
        document.querySelector("#resourceList");

    if (!container) return;


    const term =
        document.querySelector("#resourceSearch")
            .value.toLowerCase();

    const type =
        document.querySelector("#resourceType").value;


    const filtered = resources.filter(resource => {

        const matchesType =
            type === "all" || resource.type === type;

        const matchesSearch =
            `${resource.code} ${resource.title} ${resource.level} ${resource.session}`
                .toLowerCase()
                .includes(term);

        return matchesType && matchesSearch;

    });


    if (!filtered.length) {

        container.innerHTML =
            '<div class="empty-state">No resources match your search.</div>';

        return;

    }


    container.innerHTML = filtered.map(resource => `

        <article class="resource-card">

            <span class="pdf-icon">PDF</span>

            <span class="tag">
                ${resource.label}
            </span>

            <h3>${resource.title}</h3>

            <p>
                ${resource.code} · ${resource.level}
            </p>

            <p>
                ${resource.semester} · ${resource.session}
            </p>

            <a
                href="${resource.file}"
                target="_blank"
                rel="noopener">

                Open PDF ↗

            </a>

        </article>

    `).join("");

}


// EVENT LISTENERS

$("#announcementSearch").addEventListener(
    "input",
    filterAnnouncements
);

$("#announcementFilter").addEventListener(
    "change",
    filterAnnouncements
);

["questionSearch", "levelFilter", "semesterFilter"].forEach(id => {

    $("#" + id).addEventListener(
        id === "questionSearch" ? "input" : "change",
        renderCourses
    );

});

$("#resourceSearch").addEventListener(
    "input",
    renderResources
);

$("#resourceType").addEventListener(
    "change",
    renderResources
);


// INITIAL DISPLAY

renderAnnouncements(
    "#homeAnnouncements",
    announcements.slice(0, 3)
);

filterAnnouncements();

renderCourses();

renderSessions();

renderResources();