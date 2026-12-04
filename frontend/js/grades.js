

function initializeGradesPage() {
    const courseSelect = document.getElementById('gradeCourse');
    const assessmentSelect = document.getElementById('gradeAssessment');

    if (!courseSelect || !assessmentSelect) {
        console.error('Grades page dropdowns were not found.');
        return;
    }

    // Prevent duplicate event listeners.
    if (courseSelect.dataset.gradesInitialized === 'true') {
        loadGradeCourses();
        return;
    }

    courseSelect.dataset.gradesInitialized = 'true';

    courseSelect.addEventListener('change', async () => {
        await loadAssessments();
    });

    assessmentSelect.addEventListener('change', async () => {
        await loadGradeSheet();
    });

    loadGradeCourses();
}

// Run immediately if the page has already loaded.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeGradesPage);
} else {
    initializeGradesPage();
}

// Allow the dashboard to initialize this page after dynamic loading.
window.initializeGradesPage = initializeGradesPage;

// ============================================
// LOAD COURSES
// ============================================

async function loadGradeCourses() {
    const select = document.getElementById('gradeCourse');

    if (!select) {
        console.error('Course dropdown #gradeCourse was not found.');
        return;
    }

    select.innerHTML = '<option value="">Loading courses...</option>';

    try {
        const response = await api.get('/courses');
        const courses = Array.isArray(response)
            ? response
            : response?.courses || [];

        select.innerHTML = '<option value="">Select Course…</option>';

        courses.forEach(course => {
            const option = document.createElement('option');

            option.value = course.CourseID;
            option.textContent =
                `${course.CourseCode || ''} — ${course.CourseName || ''}`;

            select.appendChild(option);
        });

        if (courses.length === 0) {
            select.innerHTML =
                '<option value="">No courses available</option>';
        }
    } catch (error) {
        console.error('Failed to load courses:', error);

        select.innerHTML =
            '<option value="">Unable to load courses</option>';

        showGradeMessage(
            'Unable to load courses. Please check the API connection and try again.'
        );
    }
}

// ============================================
// LOAD ASSESSMENTS WHEN A COURSE IS SELECTED
// ============================================

async function loadAssessments() {
    const courseSelect = document.getElementById('gradeCourse');
    const assessmentSelect = document.getElementById('gradeAssessment');

    if (!courseSelect || !assessmentSelect) return;

    const courseId = courseSelect.value;

    // Reset the assessment and grade sheet when the course changes.
    assessmentSelect.innerHTML =
        '<option value="">Select Assessment…</option>';

    updateGradeSummary();

    if (!courseId) {
        showGradeMessage(
            'Select a course and assessment to load the grade sheet.'
        );
        return;
    }

    assessmentSelect.disabled = true;
    assessmentSelect.innerHTML =
        '<option value="">Loading assessments...</option>';

    try {
        const response = await api.get(`/grades/assessments/${courseId}`);

        const assessments = Array.isArray(response)
            ? response
            : response?.assessments || [];

        assessmentSelect.innerHTML =
            '<option value="">Select Assessment…</option>';

        assessments.forEach(assessment => {
            const option = document.createElement('option');

            option.value = assessment.AssessmentID;
            option.textContent =
                `${assessment.AssessmentName} (${assessment.Weighting}%)`;

            assessmentSelect.appendChild(option);
        });

        if (assessments.length === 0) {
            assessmentSelect.innerHTML =
                '<option value="">No assessments available</option>';

            showGradeMessage(
                'No assessments were found for this course.'
            );
        }
    } catch (error) {
        console.error('Failed to load assessments:', error);

        assessmentSelect.innerHTML =
            '<option value="">Unable to load assessments</option>';

        showGradeMessage(
            'Unable to load assessments. Check the grades API.'
        );
    } finally {
        assessmentSelect.disabled = false;
        updateGradeSummary();
    }
}

// ============================================
// LOAD STUDENTS AND GRADES
// ============================================

async function loadGradeSheet() {
    const courseId = document.getElementById('gradeCourse')?.value;
    const assessmentId = document.getElementById('gradeAssessment')?.value;

    updateGradeSummary();

    if (!courseId || !assessmentId) {
        showGradeMessage(
            'Select a course and assessment to load the grade sheet.'
        );
        return;
    }

    const container = document.getElementById('gradeEntryTable');

    if (container) {
        container.innerHTML =
            '<p style="text-align:center;padding:32px;color:#607D9B;">Loading student grades...</p>';
    }

    try {
        const response = await api.get(
            `/grades?courseId=${encodeURIComponent(courseId)}&assessmentId=${encodeURIComponent(assessmentId)}`
        );

        renderGradeSheet(response, assessmentId);
        updateGradeSummary();
    } catch (error) {
        console.error('Failed to load grade sheet:', error);

        showGradeMessage(
            'Unable to load student grades. Please check the API and try again.'
        );
    }
}

// Keep compatibility with existing HTML that calls this function.
async function loadAssessmentGrades() {
    const courseId = document.getElementById('gradeCourse')?.value;
    const assessmentId = document.getElementById('gradeAssessment')?.value;

    if (!courseId) {
        await loadAssessments();
        return;
    }

    if (!assessmentId) {
        await loadAssessments();
        return;
    }

    await loadGradeSheet();
}

// ============================================
// UPDATE SUMMARY CARDS
// ============================================

function updateGradeSummary() {
    const courseSelect = document.getElementById('gradeCourse');
    const assessmentSelect = document.getElementById('gradeAssessment');

    const courseSummary = document.getElementById('gradeSelectedCourse');
    const assessmentSummary = document.getElementById('gradeSelectedAssessment');
    const statusSummary = document.getElementById('gradeSheetStatus');

    if (courseSummary) {
        courseSummary.textContent =
            courseSelect?.selectedOptions[0]?.textContent || '—';

        if (!courseSelect?.value) {
            courseSummary.textContent = '—';
        }
    }

    if (assessmentSummary) {
        assessmentSummary.textContent =
            assessmentSelect?.value
                ? assessmentSelect.selectedOptions[0].textContent
                : '—';
    }

    if (statusSummary) {
        statusSummary.textContent =
            courseSelect?.value && assessmentSelect?.value
                ? 'Selected'
                : 'Not loaded';
    }
}

// ============================================
// DISPLAY GRADE SHEET
// ============================================

function renderGradeSheet(data, assessmentId) {
    const container = document.getElementById('gradeEntryTable');

    if (!container) return;

    const students = Array.isArray(data?.students)
        ? data.students
        : [];

    const maxMarks = Number(data?.maxMarks);

    const countElement = document.getElementById('gradeStudentCount');

    if (countElement) {
        countElement.textContent = `${students.length} student(s)`;
    }

    const statusElement = document.getElementById('gradeSheetStatus');

    if (statusElement) {
        statusElement.textContent = 'Loaded';
    }

    if (students.length === 0) {
        container.innerHTML = `
            <div style="text-align:center;padding:32px;color:#607D9B;">
                No enrolled students were found for this course.
            </div>
        `;
        return;
    }

    if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
        container.innerHTML = `
            <p style="padding:24px;color:#b42318;">
                The assessment maximum marks are missing or invalid.
                Please check the grades API response.
            </p>
        `;
        return;
    }

    container.innerHTML = `
        <div style="overflow-x:auto;">
            <table class="data-table" style="width:100%;border-collapse:collapse;">
                <thead>
                    <tr>
                        <th>Student</th>
                        <th>Student Number</th>
                        <th>Marks (/${maxMarks})</th>
                        <th>Grade Band</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    ${students.map(student => {
                        const enrolmentId = Number(student.EnrolmentID);
                        const name = escapeGradeText(
                            `${student.FirstName || ''} ${student.LastName || ''}`.trim()
                        );
                        const studentNumber = escapeGradeText(student.StudentNumber);

                        const marks = student.MarksObtained ?? '';
                        const band = student.GradeBand || '—';

                        return `
                            <tr id="row-${enrolmentId}">
                                <td>${name}</td>
                                <td><code>${studentNumber}</code></td>

                                <td>
                                    <input
                                        type="number"
                                        class="form-control"
                                        id="mark-${enrolmentId}"
                                        value="${marks}"
                                        min="0"
                                        max="${maxMarks}"
                                        step="0.5"
                                        style="width:100px;"
                                        aria-label="Marks for ${name}"
                                        oninput="updateGradeBand(${enrolmentId}, ${maxMarks})">
                                </td>

                                <td id="band-${enrolmentId}">
                                    ${renderBand(band)}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        class="btn btn--primary btn--sm"
                                        onclick="saveGrade(${enrolmentId}, ${Number(assessmentId)}, ${maxMarks})">
                                        Save
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>

        <div style="display:flex;justify-content:flex-end;padding-top:16px;">
            <button
                type="button"
                id="saveAllGradesBtn"
                class="btn btn--primary"
                onclick="saveAllGrades(${Number(assessmentId)}, ${maxMarks})">
                Save All Grades
            </button>
        </div>
    `;
}

// ============================================
// SAFE TEXT AND GRADE BAND HELPERS
// ============================================

function escapeGradeText(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function bandClass(band) {
    return {
        Distinction: 'success',
        Merit: 'info',
        Pass: 'warning',
        Fail: 'danger'
    }[band] || 'info';
}

function calculateGradeBand(marks, maxMarks) {
    if (!Number.isFinite(marks) ||
        !Number.isFinite(maxMarks) ||
        maxMarks <= 0) {
        return '—';
    }

    const percentage = (marks / maxMarks) * 100;

    return percentage >= 70
        ? 'Distinction'
        : percentage >= 60
            ? 'Merit'
            : percentage >= 50
                ? 'Pass'
                : 'Fail';
}

function renderBand(band) {
    if (!band || band === '—') return '—';

    return `
        <span class="badge badge--${bandClass(band)}">
            ${escapeGradeText(band)}
        </span>
    `;
}

function updateGradeBand(enrolmentId, maxMarks) {
    const input = document.getElementById(`mark-${enrolmentId}`);
    const bandCell = document.getElementById(`band-${enrolmentId}`);

    if (!input || !bandCell) return;

    if (input.value.trim() === '') {
        bandCell.innerHTML = '—';
        return;
    }

    const marks = Number(input.value);

    if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
        bandCell.innerHTML = `
            <span style="color:#b42318;font-size:12px;">
                Enter 0–${maxMarks}
            </span>
        `;
        return;
    }

    bandCell.innerHTML = renderBand(
        calculateGradeBand(marks, maxMarks)
    );
}

// ============================================
// SAVE ONE GRADE
// ============================================

async function saveGrade(enrolmentId, assessmentId, maxMarks) {
    const input = document.getElementById(`mark-${enrolmentId}`);

    if (!input || input.value.trim() === '') {
        notifyGrade('Enter a valid mark.', 'error');
        return;
    }

    const marks = Number(input.value);

    if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
        notifyGrade(`Marks must be between 0 and ${maxMarks}.`, 'error');
        return;
    }

    try {
        await api.post('/grades', {
            enrolmentId,
            assessmentId,
            marksObtained: marks
        });

        notifyGrade('Grade saved successfully.', 'success');
        await loadGradeSheet();
    } catch (error) {
        console.error('Save grade error:', error);
        notifyGrade(error.message || 'Failed to save grade.', 'error');
    }
}

// ============================================
// SAVE ALL GRADES
// ============================================

async function saveAllGrades(assessmentId, maxMarks) {
    const inputs = Array.from(
        document.querySelectorAll('#gradeEntryTable input[id^="mark-"]')
    );

    if (inputs.length === 0) {
        notifyGrade('There are no student grades to save.', 'error');
        return;
    }

    const grades = [];

    for (const input of inputs) {
        if (input.value.trim() === '') {
            notifyGrade('Enter marks for all students before saving all grades.', 'error');
            input.focus();
            return;
        }

        const marks = Number(input.value);

        if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
            notifyGrade(`Every mark must be between 0 and ${maxMarks}.`, 'error');
            input.focus();
            return;
        }

        const enrolmentId = Number(input.id.replace('mark-', ''));

        grades.push({
            enrolmentId,
            assessmentId,
            marksObtained: marks
        });
    }

    const button = document.getElementById('saveAllGradesBtn');

    if (button) {
        button.disabled = true;
        button.textContent = 'Saving...';
    }

    try {
        // Uses the existing single-grade endpoint for each student.
        // This avoids assuming that a bulk-save API exists.
        for (const grade of grades) {
            await api.post('/grades', grade);
        }

        notifyGrade('All grades saved successfully.', 'success');
        await loadGradeSheet();
    } catch (error) {
        console.error('Save all grades error:', error);

        notifyGrade(
            error.message || 'Some grades could not be saved. Please check and try again.',
            'error'
        );
    } finally {
        const currentButton = document.getElementById('saveAllGradesBtn');

        if (currentButton) {
            currentButton.disabled = false;
            currentButton.textContent = 'Save All Grades';
        }
    }
}

// ============================================
// DISPLAY MESSAGES
// ============================================

function showGradeMessage(message) {
    const container = document.getElementById('gradeEntryTable');
    const countElement = document.getElementById('gradeStudentCount');
    const statusElement = document.getElementById('gradeSheetStatus');

    if (container) {
        container.innerHTML = `
            <div style="text-align:center;padding:32px;color:#607D9B;">
                ${escapeGradeText(message)}
            </div>
        `;
    }

    if (countElement) {
        countElement.textContent = 'No grade sheet loaded';
    }

    if (statusElement) {
        statusElement.textContent = 'Not loaded';
    }
}

function notifyGrade(message, type) {
    if (typeof showToast === 'function') {
        showToast(message, type);
    } else {
        alert(message);
    }
}

// ============================================
// MAKE FUNCTIONS AVAILABLE TO HTML HANDLERS
// ============================================

window.loadAssessmentGrades = loadAssessmentGrades;
window.loadAssessments = loadAssessments;
window.loadGradeSheet = loadGradeSheet;
window.renderGradeSheet = renderGradeSheet;
window.updateGradeBand = updateGradeBand;
window.saveGrade = saveGrade;
window.saveAllGrades = saveAllGrades;
