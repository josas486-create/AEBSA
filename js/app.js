// =====================================================
// AEBSA DIGITAL HUB
// Front-end prototype
// Real accounts, shared attendance and uploads require
// a secure backend such as Supabase.
// =====================================================


// =====================================================
// 1. DEPARTMENTAL ANNOUNCEMENTS
// =====================================================

const announcements = [
  {
    category: "academic",
    label: "Academic",
    date: "27 Nov 2026",
    title: "Seminar preparation reminder",
    body: "Students preparing departmental seminars should confirm their topics and meet their assigned supervisors for the next stage of preparation."
  },
  {
    category: "aebsa",
    label: "AEBSA",
    date: "25 Nov 2026",
    title: "AEBSA general update",
    body: "Please keep an eye on official AEBSA communication channels for updates on upcoming activities and student engagement."
  },
  {
    category: "events",
    label: "Events",
    date: "22 Nov 2026",
    title: "Departmental academic engagement",
    body: "Further information about the next departmental academic engagement will be shared once arrangements are confirmed."
  },
  {
    category: "academic",
    label: "Academic",
    date: "19 Nov 2026",
    title: "Past question contributions",
    body: "Students with past examination papers are encouraged to submit clear copies for review before they are added to the resource library."
  }
];


// =====================================================
// 2. PAST QUESTIONS
// No unverified course names are preloaded.
// Verified course records can be added later.
// =====================================================

const courses = [];


// =====================================================
// 3. GENERAL NAVIGATION
// =====================================================

const $ = (selector) => document.querySelector(selector);

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === `page-${name}`);
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  $("#sidebar").classList.remove("open");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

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

$("#menuToggle").addEventListener("click", () => {
  $("#sidebar").classList.toggle("open");
});


// =====================================================
// 4. ANNOUNCEMENTS
// =====================================================

function renderAnnouncements(target, items) {
  const element = $(target);

  if (!element) return;

  if (!items.length) {
    element.innerHTML = `
      <div class="empty-state">
        No announcements match your search.
      </div>
    `;
    return;
  }

  element.innerHTML = items.map(item => `
    <article class="${target === "#homeAnnouncements" ? "announcement-item" : "announcement-card"}">

      <span class="tag">${item.label}</span>

      <h3>${item.title}</h3>

      <p>${item.body}</p>

      <span class="announcement-meta">${item.date}</span>

    </article>
  `).join("");
}


function filterAnnouncements() {
  const term = ($("#announcementSearch")?.value || "").toLowerCase();

  const category = $("#announcementFilter")?.value || "all";

  const filtered = announcements.filter(item => {

    const matchesCategory =
      category === "all" || item.category === category;

    const matchesSearch =
      `${item.title} ${item.body}`.toLowerCase().includes(term);

    return matchesCategory && matchesSearch;

  });

  renderAnnouncements("#allAnnouncements", filtered);
}


// =====================================================
// 5. PAST QUESTION SEARCH
// =====================================================

function renderCourses() {

  const term = ($("#questionSearch")?.value || "").trim();

  const level = $("#levelFilter")?.value || "all";

  const semester = $("#semesterFilter")?.value || "all";

  const filtered = courses.filter(course => {

    const matchesLevel =
      level === "all" || course.level === level;

    const matchesSemester =
      semester === "all" || course.semester === semester;

    const matchesSearch =
      `${course.code} ${course.title}`
        .toLowerCase()
        .includes(term.toLowerCase());

    return matchesLevel && matchesSemester && matchesSearch;

  });

  const container = $("#questionCourses");

  if (!container) return;

  if (!filtered.length) {

    container.innerHTML = `
      <div class="empty-state">

        <strong>No verified course papers have been added yet.</strong>

        <br><br>

        ${
          term
            ? `There are no records matching "${term.replace(/[&<>"']/g, "")}".`
            : "Enter a course code or course title in the search box. Papers will appear here after they have been added and verified by the department."
        }

      </div>
    `;

    return;
  }

  container.innerHTML = filtered.map(course => `
    <article class="course-card">

      <span class="course-code">${escapeText(course.code)}</span>

      <h3>${escapeText(course.title)}</h3>

      <p>${escapeText(course.level)} Level · ${escapeText(course.semester)} semester</p>

      <p>${course.papers} paper(s) available</p>

      <button class="small-button" data-practise="${escapeText(course.code)}">
        Open practice →
      </button>

    </article>
  `).join("");

  document.querySelectorAll("[data-practise]").forEach(button => {

    button.addEventListener("click", () => {

      alert(
        `Practice for ${button.dataset.practise} will be available when verified questions and answer keys have been added.`
      );

    });

  });

}


$("#announcementSearch").addEventListener("input", filterAnnouncements);

$("#announcementFilter").addEventListener("change", filterAnnouncements);

["questionSearch", "levelFilter", "semesterFilter"].forEach(id => {

  $("#" + id).addEventListener(
    id === "questionSearch" ? "input" : "change",
    renderCourses
  );

});


renderAnnouncements("#homeAnnouncements", announcements.slice(0, 3));

filterAnnouncements();

renderCourses();


// =====================================================
// 6. RESOURCES AND PDF LIBRARY
// No incorrect sample resources are preloaded.
// =====================================================

const resources = [];


function renderResources() {

  const container = document.querySelector("#resourceList");

  if (!container) return;

  const term = (
    document.querySelector("#resourceSearch")?.value || ""
  ).toLowerCase();

  const type =
    document.querySelector("#resourceType")?.value || "all";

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

    container.innerHTML = `
      <div class="empty-state">
        No verified resources have been added yet.
        Search by course code or title after the department uploads approved materials.
      </div>
    `;

    return;
  }


  container.innerHTML = filtered.map(resource => `

    <article class="resource-card">

      <span class="pdf-icon">PDF</span>

      <span class="tag">${escapeText(resource.label)}</span>

      <h3>${escapeText(resource.title)}</h3>

      <p>${escapeText(resource.code)} · ${escapeText(resource.level)}</p>

      <p>${escapeText(resource.semester)} · ${escapeText(resource.session)}</p>

      <a href="${escapeText(resource.file)}" target="_blank" rel="noopener">
        Open PDF ↗
      </a>

    </article>

  `).join("");

}


document.querySelector("#resourceSearch")?.addEventListener(
  "input",
  renderResources
);

document.querySelector("#resourceType")?.addEventListener(
  "change",
  renderResources
);

renderResources();


// =====================================================
// 7. STUDENT PROFILE
// Saved in the current browser only.
// =====================================================

const profileForm = document.querySelector("#studentProfileForm");

const profileStorageKey = "aebsaStudentProfile";


function loadStudentProfile() {

  const saved = JSON.parse(
    localStorage.getItem(profileStorageKey) || "{}"
  );

  if (!profileForm) return;

  document.querySelector("#studentFullName").value =
    saved.fullName || "";

  document.querySelector("#studentMatric").value =
    saved.matric || "";

  document.querySelector("#studentLevel").value =
    saved.level || "";

  document.querySelector("#studentSession").value =
    saved.session || "";

  document.querySelector("#studentClassDetails").value =
    saved.classDetails || "";

  updateProfileDisplay(saved);

}


function updateProfileDisplay(profile) {

  const level = profile.level
    ? `${profile.level}L`
    : "Not set";

  const session = profile.session ||
    "Enter your details below";

  const name = profile.fullName ||
    "Student profile";

  const sidebarName =
    document.querySelector("#sidebarStudentName");

  const sidebarLevel =
    document.querySelector("#sidebarStudentLevel");


  if (document.querySelector("#profileLevelDisplay")) {

    document.querySelector("#profileLevelDisplay").textContent =
      level;

    document.querySelector("#profileSessionDisplay").textContent =
      session;

  }


  if (sidebarName) {
    sidebarName.textContent = name;
  }

  if (sidebarLevel) {

    sidebarLevel.textContent = profile.level
      ? `${profile.level} Level`
      : "Level not entered";

  }

}


if (profileForm) {

  profileForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const profile = {

      fullName: document.querySelector("#studentFullName").value.trim(),

      matric: document.querySelector("#studentMatric").value.trim(),

      level: document.querySelector("#studentLevel").value,

      session: document.querySelector("#studentSession").value.trim(),

      classDetails: document.querySelector("#studentClassDetails").value.trim()

    };


    localStorage.setItem(
      profileStorageKey,
      JSON.stringify(profile)
    );

    updateProfileDisplay(profile);

    document.querySelector("#profileSaveMessage").textContent =
      "Your details have been saved on this device.";

  });

  loadStudentProfile();

}


// =====================================================
// 8. CLASS DIRECTORY
// Class details are entered manually.
// =====================================================

const classForm = document.querySelector("#classDetailsForm");

const classStorageKey = "aebsaClassDirectory";

let classEntries = JSON.parse(
  localStorage.getItem(classStorageKey) || "[]"
);


// =====================================================
// 9. TEXT SECURITY
// =====================================================

function escapeText(value) {

  return String(value || "").replace(/[&<>"']/g, character => ({

    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"

  }[character]));

}


// =====================================================
// 10. SAVE CLASS DETAILS
// =====================================================

function saveClassEntries() {

  localStorage.setItem(
    classStorageKey,
    JSON.stringify(classEntries)
  );

  renderClassEntries();

}


function renderClassEntries() {

  const list = document.querySelector("#classDirectoryList");

  if (!list) return;


  if (!classEntries.length) {

    list.innerHTML = `
      <div class="empty-state">
        No class details have been entered yet.
        Use the form above to add a class.
      </div>
    `;

    return;

  }


  list.innerHTML = classEntries.map((entry, index) => `

    <article class="class-directory-card">

      <h4>${escapeText(entry.name)}</h4>

      <p>
        <strong>Session:</strong>
        ${escapeText(entry.session || "Not specified")}
      </p>

      <p>
        <strong>Course representative:</strong>
        ${escapeText(entry.rep || "Not entered")}
      </p>

      <p>
        <strong>Approved contact:</strong>
        ${escapeText(entry.contact || "Not entered")}
      </p>

      <div class="class-card-actions">

        <button type="button" data-edit-class="${index}">
          Edit
        </button>

        <button type="button" data-delete-class="${index}">
          Delete
        </button>

      </div>

    </article>

  `).join("");


  // EDIT CLASS DETAILS

  document.querySelectorAll("[data-edit-class]").forEach(button => {

    button.addEventListener("click", () => {

      const index = Number(button.dataset.editClass);

      const entry = classEntries[index];

      document.querySelector("#classEditIndex").value = index;

      document.querySelector("#className").value = entry.name;

      document.querySelector("#classSession").value = entry.session;

      document.querySelector("#classRep").value = entry.rep;

      document.querySelector("#classContact").value = entry.contact;

      document.querySelector("#classSaveMessage").textContent =
        "Editing selected class details.";

      document.querySelector("#className").focus();

    });

  });


  // DELETE CLASS DETAILS

  document.querySelectorAll("[data-delete-class]").forEach(button => {

    button.addEventListener("click", () => {

      const index = Number(button.dataset.deleteClass);

      if (confirm("Delete these class details from this browser?")) {

        classEntries.splice(index, 1);

        saveClassEntries();

      }

    });

  });

}


// =====================================================
// 11. CLEAR CLASS FORM
// =====================================================

function clearClassForm() {

  if (!classForm) return;

  classForm.reset();

  document.querySelector("#classEditIndex").value = "";

  document.querySelector("#classSaveMessage").textContent = "";

}


if (classForm) {

  classForm.addEventListener("submit", event => {

    event.preventDefault();

    const entry = {

      name: document.querySelector("#className").value.trim(),

      session: document.querySelector("#classSession").value.trim(),

      rep: document.querySelector("#classRep").value.trim(),

      contact: document.querySelector("#classContact").value.trim()

    };


    const editIndex =
      document.querySelector("#classEditIndex").value;


    if (editIndex === "") {

      classEntries.push(entry);

      document.querySelector("#classSaveMessage").textContent =
        "Class details added.";

    } else {

      classEntries[Number(editIndex)] = entry;

      document.querySelector("#classSaveMessage").textContent =
        "Class details updated.";

    }


    saveClassEntries();

    classForm.reset();

    document.querySelector("#classEditIndex").value = "";

  });


  document.querySelector("#cancelClassEdit").addEventListener(
    "click",
    clearClassForm
  );

  renderClassEntries();

}


// =====================================================
// 12. ATTENDANCE CENTRE
// Sessions and records are stored in this browser only.
// =====================================================

const attendanceSessionsKey = "aebsaAttendanceSessions";

const attendanceRecordsKey = "aebsaAttendanceRecords";

let attendanceSessions = JSON.parse(
  localStorage.getItem(attendanceSessionsKey) || "[]"
);

let attendanceRecords = JSON.parse(
  localStorage.getItem(attendanceRecordsKey) || "[]"
);


function saveAttendanceSessions() {

  localStorage.setItem(
    attendanceSessionsKey,
    JSON.stringify(attendanceSessions)
  );

}


function saveAttendanceRecords() {

  localStorage.setItem(
    attendanceRecordsKey,
    JSON.stringify(attendanceRecords)
  );

}


function displayTime(value) {

  if (!value) return "";

  const [hour, minute] = value.split(":").map(Number);

  const date = new Date();

  date.setHours(hour, minute, 0, 0);

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });

}


function isAttendanceOpen(session) {

  const now = new Date();

  const start = new Date(
    `${session.date}T${session.startTime}`
  );

  const end = new Date(
    `${session.date}T${session.endTime}`
  );

  return session.status === "Open" &&
    now >= start &&
    now <= end;

}


function refreshAttendanceStatus() {

  let changed = false;

  const now = new Date();

  attendanceSessions.forEach(session => {

    const end = new Date(
      `${session.date}T${session.endTime}`
    );

    if (session.status === "Open" && now > end) {

      session.status = "Closed";

      changed = true;

    }

  });


  if (changed) {
    saveAttendanceSessions();
  }

}


// =====================================================
// 13. STUDENT ATTENDANCE CHECK-IN OPTIONS
// =====================================================

function renderCheckInSessions() {

  const select = document.querySelector("#checkInSession");

  if (!select) return;

  refreshAttendanceStatus();

  const open = attendanceSessions.filter(isAttendanceOpen);

  select.innerHTML =
    '<option value="">Select an open session</option>' +

    open.map(session => `

      <option value="${escapeText(session.id)}">

        ${escapeText(session.courseCode)} — ${escapeText(session.date)}

      </option>

    `).join("");

}


// =====================================================
// 14. DISPLAY ATTENDANCE SESSIONS
// =====================================================

function renderAttendanceSessions() {

  const target = document.querySelector("#attendanceSessions");

  if (!target) return;

  refreshAttendanceStatus();


  if (!attendanceSessions.length) {

    target.innerHTML = `
      <div class="empty-state">
        No attendance sessions have been created yet.
      </div>
    `;

  } else {

    target.innerHTML = attendanceSessions.slice().reverse().map(session => {

      const count = attendanceRecords.filter(
        record => record.sessionId === session.id
      ).length;

      const status = isAttendanceOpen(session)
        ? "Open now"
        : session.status === "Closed"
          ? "Closed"
          : "Not open yet";


      return `

        <article class="attendance-session-row">

          <div class="attendance-session-details">

            <strong>
              ${escapeText(session.courseCode)}
              ${session.courseTitle
                ? " · " + escapeText(session.courseTitle)
                : ""}
            </strong>

            <span>
              ${escapeText(session.date)}
              · ${displayTime(session.startTime)}
              – ${displayTime(session.endTime)}
            </span>

            ${session.note
              ? `<span>${escapeText(session.note)}</span>`
              : ""}

            <span>
              Status: ${status}
              · ${count} student(s) marked present
            </span>

          </div>

          ${
            session.status !== "Closed"
              ? `<button class="small-button" type="button" data-close-attendance="${escapeText(session.id)}">Close session</button>`
              : '<span class="tag">Closed</span>'
          }

        </article>

      `;

    }).join("");

  }


  // CLOSE ATTENDANCE SESSION

  target.querySelectorAll("[data-close-attendance]").forEach(button => {

    button.addEventListener("click", () => {

      const session = attendanceSessions.find(
        item => item.id === button.dataset.closeAttendance
      );

      if (
        session &&
        confirm(`Close attendance for ${session.courseCode}?`)
      ) {

        session.status = "Closed";

        saveAttendanceSessions();

        renderAttendanceSessions();

      }

    });

  });


  renderCheckInSessions();

}


// =====================================================
// 15. CREATE ATTENDANCE SESSION
// =====================================================

const attendanceForm =
  document.querySelector("#attendanceSessionForm");


if (attendanceForm) {

  attendanceForm.addEventListener("submit", event => {

    event.preventDefault();

    const courseCode =
      document.querySelector("#attendanceCourseCode").value.trim().toUpperCase();

    const courseTitle =
      document.querySelector("#attendanceCourseTitle").value.trim();

    const date =
      document.querySelector("#attendanceDate").value;

    const startTime =
      document.querySelector("#attendanceStartTime").value;

    const endTime =
      document.querySelector("#attendanceEndTime").value;

    const note =
      document.querySelector("#attendanceNote").value.trim();

    const start = new Date(`${date}T${startTime}`);

    const end = new Date(`${date}T${endTime}`);

    const message =
      document.querySelector("#attendanceMessage");


    if (end <= start) {

      message.textContent =
        "The closing time must be later than the start time.";

      return;

    }


    if (end < new Date()) {

      message.textContent =
        "The selected session has already ended.";

      return;

    }


    attendanceSessions.push({

      id: (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : String(Date.now()),

      courseCode,

      courseTitle,

      date,

      startTime,

      endTime,

      note,

      status: "Open",

      createdAt: new Date().toISOString()

    });


    saveAttendanceSessions();

    attendanceForm.reset();

    message.textContent =
      "Session saved in this browser.";

    renderAttendanceSessions();

  });

}


// =====================================================
// 16. STUDENT ATTENDANCE SUBMISSION
// =====================================================

const studentAttendanceForm =
  document.querySelector("#studentAttendanceForm");


if (studentAttendanceForm) {

  studentAttendanceForm.addEventListener("submit", event => {

    event.preventDefault();

    const sessionId =
      document.querySelector("#checkInSession").value;

    const matric =
      document.querySelector("#attendanceMatric").value.trim().toUpperCase();

    const message =
      document.querySelector("#checkInMessage");

    const session = attendanceSessions.find(
      item => item.id === sessionId
    );


    if (!session || !isAttendanceOpen(session)) {

      message.textContent =
        "That session is not currently open.";

      renderAttendanceSessions();

      return;

    }


    if (!matric) {

      message.textContent =
        "Enter your matriculation number.";

      return;

    }


    const duplicate = attendanceRecords.some(record =>

      record.sessionId === sessionId &&
      record.matric === matric

    );


    if (duplicate) {

      message.textContent =
        "This matric number has already been recorded for this session.";

      return;

    }


    attendanceRecords.push({

      sessionId,

      matric,

      submittedAt: new Date().toISOString()

    });


    saveAttendanceRecords();

    studentAttendanceForm.reset();

    message.textContent =
      "Attendance recorded in this browser.";

    renderAttendanceSessions();

  });

}


renderAttendanceSessions();

setInterval(renderAttendanceSessions, 30000);


// =====================================================
// 17. LECTURER CENTRE
// Material information is saved in localStorage.
// Attached files are saved in IndexedDB.
// Both are stored in this browser only.
// =====================================================

const lecturerItemsKey = "aebsaLecturerMaterials";

let lecturerItems = JSON.parse(
  localStorage.getItem(lecturerItemsKey) || "[]"
);

const lecturerDbName = "AEBSAHubFiles";

const lecturerStoreName = "lecturerMaterials";


// =====================================================
// 18. OPEN LOCAL FILE DATABASE
// =====================================================

function openLecturerDatabase() {

  return new Promise((resolve, reject) => {

    if (!window.indexedDB) {

      reject(
        new Error("This browser does not support local file storage.")
      );

      return;

    }


    const request = indexedDB.open(lecturerDbName, 1);


    request.onupgradeneeded = () => {

      const db = request.result;

      if (!db.objectStoreNames.contains(lecturerStoreName)) {

        db.createObjectStore(
          lecturerStoreName,
          { keyPath: "id" }
        );

      }

    };


    request.onsuccess = () => resolve(request.result);

    request.onerror = () => reject(request.error);

  });

}


// =====================================================
// 19. SAVE LECTURER FILE
// =====================================================

async function saveLecturerFile(id, file) {

  if (!file) return;

  const db = await openLecturerDatabase();

  return new Promise((resolve, reject) => {

    const transaction = db.transaction(
      lecturerStoreName,
      "readwrite"
    );

    transaction.objectStore(lecturerStoreName).put({

      id,

      name: file.name,

      type: file.type,

      blob: file

    });


    transaction.oncomplete = () => {

      db.close();

      resolve();

    };


    transaction.onerror = () => {

      db.close();

      reject(transaction.error);

    };

  });

}


// =====================================================
// 20. GET LECTURER FILE
// =====================================================

async function getLecturerFile(id) {

  const db = await openLecturerDatabase();

  return new Promise((resolve, reject) => {

    const request = db
      .transaction(lecturerStoreName, "readonly")
      .objectStore(lecturerStoreName)
      .get(id);


    request.onsuccess = () => {

      const result = request.result;

      db.close();

      resolve(result || null);

    };


    request.onerror = () => {

      db.close();

      reject(request.error);

    };

  });

}


// =====================================================
// 21. DELETE LECTURER FILE
// =====================================================

async function deleteLecturerFile(id) {

  const db = await openLecturerDatabase();

  return new Promise((resolve, reject) => {

    const transaction = db.transaction(
      lecturerStoreName,
      "readwrite"
    );

    transaction.objectStore(lecturerStoreName).delete(id);


    transaction.oncomplete = () => {

      db.close();

      resolve();

    };


    transaction.onerror = () => {

      db.close();

      reject(transaction.error);

    };

  });

}


// =====================================================
// 22. SAVE LECTURER INFORMATION
// =====================================================

function saveLecturerMetadata() {

  localStorage.setItem(
    lecturerItemsKey,
    JSON.stringify(lecturerItems)
  );

}


// =====================================================
// 23. DISPLAY LECTURER MATERIALS
// =====================================================

function renderLecturerMaterials() {

  const target =
    document.querySelector("#lecturerMaterialList");

  if (!target) return;


  if (!lecturerItems.length) {

    target.innerHTML = `
      <div class="empty-state">
        No lecturer materials have been added yet.
      </div>
    `;

    return;

  }


  target.innerHTML = lecturerItems.slice().reverse().map(item => `

    <article class="lecturer-material-card">

      <div class="lecturer-material-heading">

        <div>

          <span class="tag">
            ${escapeText(item.type)}
          </span>

          <h3>
            ${escapeText(item.title)}
          </h3>

        </div>

        <button
          class="small-button danger-button"
          type="button"
          data-delete-lecturer-item="${escapeText(item.id)}">

          Delete

        </button>

      </div>


      <p>
        <strong>
          ${escapeText(item.courseCode)}
          — ${escapeText(item.courseTitle)}
        </strong>
      </p>


      <p>

        ${escapeText(item.lecturerName)}

        ${
          item.lecturerTitle
            ? " · " + escapeText(item.lecturerTitle)
            : ""
        }

      </p>


      <p>

        ${escapeText(item.level)}
        · ${escapeText(item.semester)}
        · ${escapeText(item.academicSession || "Session not specified")}

      </p>


      ${
        item.description
          ? `<p class="lecturer-description">${escapeText(item.description).replace(/\n/g, "<br>")}</p>`
          : ""
      }


      ${
        item.fileName
          ? `<button class="text-button" type="button" data-download-lecturer-file="${escapeText(item.id)}">Open attached file: ${escapeText(item.fileName)}</button>`
          : '<small class="muted">No file attached</small>'
      }

    </article>

  `).join("");


  // DELETE MATERIAL

  target.querySelectorAll("[data-delete-lecturer-item]").forEach(button => {

    button.addEventListener("click", async () => {

      const id = button.dataset.deleteLecturerItem;

      if (!confirm("Delete this lecturer material from this browser?")) {
        return;
      }

      lecturerItems = lecturerItems.filter(
        item => item.id !== id
      );


      try {

        await deleteLecturerFile(id);

      } catch (error) {

        console.warn(error);

      }


      saveLecturerMetadata();

      renderLecturerMaterials();

    });

  });


  // OPEN / DOWNLOAD ATTACHED FILE

  target.querySelectorAll("[data-download-lecturer-file]").forEach(button => {

    button.addEventListener("click", async () => {

      try {

        const stored = await getLecturerFile(
          button.dataset.downloadLecturerFile
        );


        if (!stored) {

          alert(
            "The file is not available in this browser storage."
          );

          return;

        }


        const url = URL.createObjectURL(stored.blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = stored.name;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);


      } catch (error) {

        alert(
          "Could not open the stored file. " + error.message
        );

      }

    });

  });

}


// =====================================================
// 24. LECTURER MATERIAL UPLOAD FORM
// =====================================================

const lecturerForm =
  document.querySelector("#lecturerMaterialForm");


if (lecturerForm) {

  lecturerForm.addEventListener("submit", async event => {

    event.preventDefault();

    const message =
      document.querySelector("#lecturerMaterialMessage");

    const fileInput =
      document.querySelector("#lecturerMaterialFile");

    const file = fileInput.files[0] || null;

    const maxFileSize = 15 * 1024 * 1024;


    if (file && file.size > maxFileSize) {

      message.textContent =
        "Please choose a file smaller than 15 MB for this browser preview.";

      return;

    }


    const id = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : String(Date.now());


    const item = {

      id,

      lecturerName:
        document.querySelector("#lecturerName").value.trim(),

      lecturerTitle:
        document.querySelector("#lecturerTitle").value.trim(),

      courseCode:
        document.querySelector("#lecturerCourseCode").value.trim().toUpperCase(),

      courseTitle:
        document.querySelector("#lecturerCourseTitle").value.trim(),

      level:
        document.querySelector("#lecturerLevel").value,

      semester:
        document.querySelector("#lecturerSemester").value,

      type:
        document.querySelector("#lecturerMaterialType").value,

      academicSession:
        document.querySelector("#lecturerAcademicSession").value.trim(),

      title:
        document.querySelector("#lecturerMaterialTitle").value.trim(),

      description:
        document.querySelector("#lecturerMaterialDescription").value.trim(),

      fileName:
        file ? file.name : "",

      createdAt:
        new Date().toISOString()

    };


    try {

      if (file) {

        await saveLecturerFile(id, file);

      }


      lecturerItems.push(item);

      saveLecturerMetadata();

      lecturerForm.reset();

      message.textContent =
        "Information saved in this browser.";

      renderLecturerMaterials();


    } catch (error) {

      message.textContent =
        "Could not save the file: " + error.message;

    }

  });

}


renderLecturerMaterials();


// =====================================================
// END OF AEBSA DIGITAL HUB APP.JS
// =====================================================