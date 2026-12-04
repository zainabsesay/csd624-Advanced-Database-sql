
document.addEventListener('DOMContentLoaded', () => {
    loadCourses();

    const addCourseBtn = document.getElementById('addCourseBtn');

    if (addCourseBtn) {
        addCourseBtn.addEventListener('click', openAddCourseModal);
    } else {
        console.error(
            'Add Course button not found. Check the button ID in courses.html.'
        );
    }

    // Support search and filter controls if they exist in courses.html.
    const searchInput = document.getElementById('courseSearch');
    const levelFilter = document.getElementById('courseLevelFilter');
    const semesterFilter = document.getElementById('courseSemesterFilter');

    if (searchInput) {
        searchInput.addEventListener('input', filterCourses);
    }

    if (levelFilter) {
        levelFilter.addEventListener('change', filterCourses);
    }

    if (semesterFilter) {
        semesterFilter.addEventListener('change', filterCourses);
    }
});

let allCourses = [];

// ============================================
// HELPER: SAFELY DISPLAY TEXT
// ============================================

function escapeHTML(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ============================================
// LOAD COURSES
// ============================================

async function loadCourses() {
    const grid = document.getElementById('coursesGrid');

    if (!grid) {
        console.error('coursesGrid element was not found.');
        return;
    }

    grid.innerHTML = '<p>Loading courses...</p>';

    try {
        const response = await api.get('/courses');

        // Support a direct array or an object containing courses.
        allCourses = Array.isArray(response)
            ? response
            : response?.courses || [];

        updateCourseStatistics(allCourses);
        filterCourses();

    } catch (error) {
        console.error('Failed to load courses:', error);

        grid.innerHTML = `
            <div class="card">
                <p>Unable to load courses. Please check the API connection.</p>
                <button
                    type="button"
                    class="btn btn--ghost"
                    onclick="loadCourses()">
                    Retry
                </button>
            </div>
        `;
    }
}

// ============================================
// UPDATE COURSE STATISTICS
// ============================================

function updateCourseStatistics(courses) {
    const totalCourses = document.getElementById('totalCourses');
    const totalEnrolments = document.getElementById('totalCourseEnrolments');

    if (totalCourses) {
        totalCourses.textContent = courses.length;
    }

    if (totalEnrolments) {
        const total = courses.reduce(
            (sum, course) => sum + (Number(course.EnrolledCount) || 0),
            0
        );

        totalEnrolments.textContent = total;
    }

    const courseCount = document.getElementById('courseCount');

    if (courseCount) {
        courseCount.textContent = `${courses.length} course(s)`;
    }
}

// ============================================
// SEARCH AND FILTER COURSES
// ============================================

function filterCourses() {
    const searchInput = document.getElementById('courseSearch');
    const levelFilter = document.getElementById('courseLevelFilter');
    const semesterFilter = document.getElementById('courseSemesterFilter');

    const searchTerm = searchInput
        ? searchInput.value.trim().toLowerCase()
        : '';

    const selectedLevel = levelFilter ? levelFilter.value : '';
    const selectedSemester = semesterFilter ? semesterFilter.value : '';

    const filteredCourses = allCourses.filter(course => {
        const searchableText = [
            course.CourseCode,
            course.CourseName,
            course.LecturerName,
            course.LecturerTitle
        ].join(' ').toLowerCase();

        const matchesSearch = searchableText.includes(searchTerm);

        const matchesLevel = !selectedLevel ||
            String(course.Level) === selectedLevel;

        const matchesSemester = !selectedSemester ||
            String(course.Semester) === selectedSemester;

        return matchesSearch && matchesLevel && matchesSemester;
    });

    renderCourses(filteredCourses);

    const noCoursesMessage = document.getElementById('noCoursesMessage');

    if (noCoursesMessage) {
        noCoursesMessage.style.display =
            filteredCourses.length === 0 ? 'block' : 'none';
    }

    const courseCount = document.getElementById('courseCount');

    if (courseCount) {
        courseCount.textContent =
            `${filteredCourses.length} course(s)`;
    }
}

// ============================================
// DISPLAY COURSE CARDS
// ============================================

function renderCourses(courses) {
    const grid = document.getElementById('coursesGrid');

    if (!grid) return;

    if (!courses.length) {
        grid.innerHTML = `
            <div class="card">
                <p>No courses found.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = courses.map(course => {
        const courseName = escapeHTML(course.CourseName);
        const courseCode = escapeHTML(course.CourseCode);
        const lecturerName = escapeHTML(course.LecturerName);
        const lecturerTitle = escapeHTML(course.LecturerTitle);

        const courseId = Number(course.CourseID);
        const level = escapeHTML(course.Level);
        const semester = escapeHTML(course.Semester);
        const credits = escapeHTML(course.Credits);

        const enrolled = Number(course.EnrolledCount) || 0;
        const maximum = Number(course.MaxStudents) || 0;

        const percentage = maximum > 0
            ? Math.min(100, (enrolled / maximum) * 100)
            : 0;

        return `
            <div class="card"
                style="border-top:3px solid var(--color-blue);">

                <div style="display:flex;justify-content:space-between;align-items:start;">
                    <div>
                        <span class="badge badge--info"
                            style="margin-bottom:8px;">
                            ${courseCode}
                        </span>

                        <span class="badge badge--purple"
                            style="margin-left:4px;">
                            Level ${level}
                        </span>

                        <h3 style="font-size:1rem;color:var(--color-navy);margin:8px 0 4px;">
                            ${courseName}
                        </h3>

                        <p style="font-size:.8rem;color:#607D9B;">
                            ${lecturerTitle} ${lecturerName}
                            &nbsp;|&nbsp; Semester ${semester}
                            &nbsp;|&nbsp; ${credits} credits
                        </p>
                    </div>
                </div>

                <div style="margin-top:12px;padding-top:12px;border-top:var(--border);
                    display:flex;align-items:center;justify-content:space-between;gap:12px;">

                    <div style="flex:1;min-width:0;">
                        <span style="font-size:1.2rem;font-weight:800;color:var(--color-navy);">
                            ${enrolled}
                        </span>

                        <span style="font-size:.8rem;color:#607D9B;">
                            / ${maximum} enrolled
                        </span>

                        <div style="width:100%;height:4px;background:#EFF4FA;border-radius:2px;margin-top:4px;">
                            <div style="width:${percentage}%;
                                height:4px;background:var(--color-blue);border-radius:2px;">
                            </div>
                        </div>
                    </div>

                    <button type="button"
                        class="btn btn--ghost btn--sm"
                        onclick="openEnrolModal(${courseId}, '${courseName.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')">
                        Enrol Student
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ============================================
// OPEN ADD COURSE FORM
// ============================================

function openAddCourseModal() {
    const existingModal = document.getElementById('courseModal');

    if (existingModal) {
        existingModal.style.display = 'flex';
        return;
    }

    const modal = document.createElement('div');

    modal.id = 'courseModal';

    modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.55);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 99999;
        padding: 20px;
        overflow-y: auto;
    `;

    modal.innerHTML = `
        <div style="
            background: white;
            padding: 24px;
            border-radius: 12px;
            width: 100%;
            max-width: 500px;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 10px 35px rgba(0,0,0,.2);
        ">

            <div style="
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
            ">
                <h2 style="color:var(--color-navy);margin:0;">
                    Add Course
                </h2>

                <button type="button"
                    id="closeCourseModal"
                    aria-label="Close form"
                    style="border:none;background:none;font-size:26px;cursor:pointer;">
                    &times;
                </button>
            </div>

            <form id="addCourseForm">

                <div class="form-group" style="margin-bottom:14px;">
                    <label class="form-label" for="courseCode">
                        Course Code *
                    </label>
                    <input class="form-control"
                        id="courseCode"
                        name="CourseCode"
                        required
                        maxlength="30"
                        style="width:100%;">
                </div>

                <div class="form-group" style="margin-bottom:14px;">
                    <label class="form-label" for="courseName">
                        Course Name *
                    </label>
                    <input class="form-control"
                        id="courseName"
                        name="CourseName"
                        required
                        maxlength="150"
                        style="width:100%;">
                </div>

                <div class="form-group" style="margin-bottom:14px;">
                    <label class="form-label" for="courseLevel">
                        Level *
                    </label>
                    <input class="form-control"
                        id="courseLevel"
                        name="Level"
                        type="number"
                        min="1"
                        step="1"
                        required
                        style="width:100%;">
                </div>

                <div class="form-group" style="margin-bottom:14px;">
                    <label class="form-label" for="courseSemester">
                        Semester *
                    </label>
                    <select class="form-control"
                        id="courseSemester"
                        name="Semester"
                        required
                        style="width:100%;">
                        <option value="">Select semester</option>
                        <option value="1">Semester 1</option>
                        <option value="2">Semester 2</option>
                    </select>
                </div>

                <div class="form-group" style="margin-bottom:14px;">
                    <label class="form-label" for="courseCredits">
                        Credits *
                    </label>
                    <input class="form-control"
                        id="courseCredits"
                        name="Credits"
                        type="number"
                        min="1"
                        step="1"
                        required
                        style="width:100%;">
                </div>

                <div class="form-group" style="margin-bottom:14px;">
                    <label class="form-label" for="courseMaxStudents">
                        Maximum Students *
                    </label>
                    <input class="form-control"
                        id="courseMaxStudents"
                        name="MaxStudents"
                        type="number"
                        min="1"
                        step="1"
                        required
                        style="width:100%;">
                </div>

                <div style="
                    display:flex;
                    gap:10px;
                    justify-content:flex-end;
                    margin-top:22px;
                ">
                    <button type="button"
                        id="cancelCourseModal"
                        class="btn btn--ghost">
                        Cancel
                    </button>

                    <button type="submit"
                        id="saveCourseBtn"
                        class="btn btn--primary">
                        Save Course
                    </button>
                </div>

            </form>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('closeCourseModal')
        .addEventListener('click', closeCourseModal);

    document.getElementById('cancelCourseModal')
        .addEventListener('click', closeCourseModal);

    document.getElementById('addCourseForm')
        .addEventListener('submit', saveCourse);

    // Close when clicking outside the form.
    modal.addEventListener('click', event => {
        if (event.target === modal) {
            closeCourseModal();
        }
    });

    // Focus the first input.
    document.getElementById('courseCode').focus();
}

// Make functions available to inline HTML event handlers.
window.openAddCourseModal = openAddCourseModal;

// ============================================
// CLOSE ADD COURSE FORM
// ============================================

function closeCourseModal() {
    const modal = document.getElementById('courseModal');

    if (modal) {
        modal.remove();
    }
}

window.closeCourseModal = closeCourseModal;

// ============================================
// SAVE COURSE
// ============================================

async function saveCourse(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const saveButton = document.getElementById('saveCourseBtn');

    if (!saveButton) return;

    const course = {
        CourseCode: form.elements['CourseCode'].value.trim(),
        CourseName: form.elements['CourseName'].value.trim(),
        Level: Number(form.elements['Level'].value),
        Semester: Number(form.elements['Semester'].value),
        Credits: Number(form.elements['Credits'].value),
        MaxStudents: Number(form.elements['MaxStudents'].value)
    };

    if (
        !course.CourseCode ||
        !course.CourseName ||
        !Number.isInteger(course.Level) ||
        course.Level < 1 ||
        ![1, 2].includes(course.Semester) ||
        !Number.isInteger(course.Credits) ||
        course.Credits < 1 ||
        !Number.isInteger(course.MaxStudents) ||
        course.MaxStudents < 1
    ) {
        alert('Please enter valid information in all required fields.');
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';

    try {
        // This payload must match the POST handler in backend/routes/courses.js.
        await api.post('/courses', course);

        if (typeof showToast === 'function') {
            showToast('Course created successfully.', 'success');
        } else {
            alert('Course created successfully.');
        }

        closeCourseModal();
        await loadCourses();

    } catch (error) {
        console.error('Save course error:', error);

        if (typeof showToast === 'function') {
            showToast(
                error.message || 'Failed to save course.',
                'error'
            );
        } else {
            alert(error.message || 'Failed to save course.');
        }

    } finally {
        const currentButton = document.getElementById('saveCourseBtn');

        if (currentButton) {
            currentButton.disabled = false;
            currentButton.textContent = 'Save Course';
        }
    }
}

window.saveCourse = saveCourse;

// ============================================
// ENROL STUDENT
// ============================================

async function openEnrolModal(courseId, courseName) {
    const studentNumber = prompt(
        `Enrol student in "${courseName}".\nEnter Student Number:`
    );

    if (!studentNumber || !studentNumber.trim()) {
        return;
    }

    const year = '2024/2025';
    const semester = 1;

    try {
        await api.post('/enrolments', {
            studentNumber: studentNumber.trim(),
            courseId,
            academicYear: year,
            semester
        });

        if (typeof showToast === 'function') {
            showToast(
                `Student enrolled in ${courseName}.`,
                'success'
            );
        } else {
            alert(`Student enrolled in ${courseName}.`);
        }

        await loadCourses();

    } catch (error) {
        console.error('Enrol student error:', error);

        if (typeof showToast === 'function') {
            showToast(
                error.message || 'Failed to enrol student.',
                'error'
            );
        } else {
            alert(error.message || 'Failed to enrol student.');
        }
    }
}

window.openEnrolModal = openEnrolModal;
window.loadCourses = loadCourses;
