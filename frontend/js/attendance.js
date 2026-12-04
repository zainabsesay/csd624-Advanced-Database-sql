
const STATUS_CYCLE = ['Present', 'Late', 'Absent', 'Excused'];

const STATUS_BADGE = {
    Present: 'success',
    Late: 'warning',
    Absent: 'danger',
    Excused: 'info'
};

/**
 * Initialize the Attendance page.
 */
async function initAttendancePage() {
    const courseSelect = document.getElementById('attCourse');
    const dateInput = document.getElementById('attDate');

    if (!courseSelect) {
        console.error('Attendance course dropdown #attCourse was not found.');
        return;
    }

    // Load courses when the page opens.
    await loadAttendanceCourses();

    // Load attendance when a course is selected.
    courseSelect.addEventListener('change', loadAttendanceSheet);

    // Reload attendance when the session date changes.
    if (dateInput) {
        dateInput.addEventListener('change', loadAttendanceSheet);
    }
}

/**
 * Load courses into the Attendance course dropdown.
 */
async function loadAttendanceCourses() {
    const courseSelect = document.getElementById('attCourse');

    if (!courseSelect) {
        return;
    }

    courseSelect.innerHTML =
        '<option value="">Loading courses...</option>';

    try {
        const courses = await api.get('/courses');

        if (!Array.isArray(courses)) {
            throw new Error('The courses API did not return a list.');
        }

        courseSelect.innerHTML =
            '<option value="">Select course...</option>';

        courses.forEach(course => {
            const option = document.createElement('option');

            option.value = course.CourseID;
            option.textContent =
                `${course.CourseCode} - ${course.CourseName}`;

            courseSelect.appendChild(option);
        });

        if (courses.length === 0) {
            courseSelect.innerHTML =
                '<option value="">No courses available</option>';
        }

        console.log(`Loaded ${courses.length} attendance courses.`);
    } catch (error) {
        console.error('Failed to load courses:', error);

        courseSelect.innerHTML =
            '<option value="">Failed to load courses</option>';

        showAttendanceError(
            'Unable to load courses. Please check the server and try again.'
        );
    }
}

/**
 * Load the attendance sheet for the selected course and date.
 */
async function loadAttendanceSheet() {
    const courseSelect = document.getElementById('attCourse');
    const dateInput = document.getElementById('attDate');
    const container = document.getElementById('attendanceSheet');

    if (!courseSelect || !dateInput || !container) {
        console.error('An Attendance page element is missing.');
        return;
    }

    const courseId = courseSelect.value;
    const date = dateInput.value;

    if (!courseId || !date) {
        container.innerHTML = `
            <p style="text-align:center;padding:32px;color:#607D9B;">
                Select a course and date to begin marking attendance.
            </p>
        `;
        return;
    }

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            Loading attendance...
        </p>
    `;

    try {
        const data = await api.get(
            `/attendance?courseId=${encodeURIComponent(courseId)}&date=${encodeURIComponent(date)}`
        );

        renderAttendanceSheet(data, courseId, date);
    } catch (error) {
        console.error('Failed to load attendance sheet:', error);

        container.innerHTML = `
            <p style="text-align:center;padding:32px;color:#c62828;">
                Unable to load attendance. Please check the server and try again.
            </p>
        `;
    }
}

/**
 * Render the attendance sheet.
 */
function renderAttendanceSheet(data, courseId, sessionDate) {
    const container = document.getElementById('attendanceSheet');

    if (!container) {
        return;
    }

    const students = Array.isArray(data.students) ? data.students : [];
    const existingRecords = Array.isArray(data.existing)
        ? data.existing
        : [];

    const statusMap = {};
    const notesMap = {};

    existingRecords.forEach(record => {
        statusMap[record.StudentID] = record.Status;
        notesMap[record.StudentID] = record.Notes || '';
    });

    const displayDate = new Date(
        `${sessionDate}T00:00:00`
    ).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    container.innerHTML = `
        <div class="card__header">
            <span class="card__title">
                ${escapeAttendanceText(data.courseName || 'Selected Course')}
                — ${displayDate}
            </span>

            <span style="font-size:.85rem;color:#607D9B;">
                ${students.length} students enrolled
            </span>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
            <button type="button"
                    class="btn btn--ghost btn--sm"
                    onclick="markAll('Present')">
                All Present
            </button>

            <button type="button"
                    class="btn btn--ghost btn--sm"
                    onclick="markAll('Absent')">
                All Absent
            </button>
        </div>

        ${
            students.length === 0
                ? `<p style="padding:24px;text-align:center;color:#607D9B;">
                       No students are enrolled in this course.
                   </p>`
                : `
                    <div style="overflow-x:auto;">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Student</th>
                                    <th>Number</th>
                                    <th>Status</th>
                                    <th>Notes</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${students.map((student, index) => {
                                    const studentId = student.StudentID;
                                    const savedStatus = statusMap[studentId];
                                    const status = STATUS_CYCLE.includes(savedStatus)
                                        ? savedStatus
                                        : 'Present';

                                    const studentName = [
                                        student.FirstName || '',
                                        student.LastName || ''
                                    ].join(' ').trim();

                                    return `
                                        <tr id="att-row-${studentId}">
                                            <td style="color:#607D9B;">
                                                ${index + 1}
                                            </td>

                                            <td style="font-weight:600;">
                                                ${escapeAttendanceText(studentName)}
                                            </td>

                                            <td>
                                                <code>
                                                    ${escapeAttendanceText(student.StudentNumber || '')}
                                                </code>
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    class="btn btn--sm badge badge--${STATUS_BADGE[status]}"
                                                    id="btn-${studentId}"
                                                    data-status="${status}"
                                                    onclick="cycleStatus(${Number(studentId)})">
                                                    ${status}
                                                </button>
                                            </td>

                                            <td>
                                                <input
                                                    type="text"
                                                    class="form-control"
                                                    id="note-${studentId}"
                                                    style="font-size:.8rem;padding:4px 8px;"
                                                    placeholder="Optional note"
                                                    value="${escapeAttendanceAttribute(notesMap[studentId] || '')}">
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                `
        }

        <div style="display:flex;justify-content:flex-end;padding-top:12px;">
            <button
                type="button"
                class="btn btn--primary"
                id="submitAttendanceBtn"
                onclick="submitAttendance(
                    ${Number(courseId)},
                    '${sessionDate}',
                    ${data.timetableId == null ? 'null' : Number(data.timetableId)}
                )">
                Submit Attendance
            </button>
        </div>
    `;

    updateAttendanceSummary();
}

/**
 * Cycle through attendance statuses.
 */
function cycleStatus(studentId) {
    const button = document.getElementById(`btn-${studentId}`);

    if (!button) {
        return;
    }

    const currentStatus = button.dataset.status;
    const currentIndex = STATUS_CYCLE.indexOf(currentStatus);
    const nextStatus =
        STATUS_CYCLE[(currentIndex + 1) % STATUS_CYCLE.length];

    setAttendanceStatus(button, nextStatus);
    updateAttendanceSummary();
}

/**
 * Update the status and badge style of an attendance button.
 */
function setAttendanceStatus(button, status) {
    button.dataset.status = status;
    button.textContent = status;
    button.className =
        `btn btn--sm badge badge--${STATUS_BADGE[status]}`;
}

/**
 * Mark all students with the selected status.
 */
function markAll(status) {
    if (!STATUS_CYCLE.includes(status)) {
        return;
    }

    document
        .querySelectorAll('#attendanceSheet tbody [id^="btn-"]')
        .forEach(button => {
            setAttendanceStatus(button, status);
        });

    updateAttendanceSummary();
}

/**
 * Calculate attendance totals if summary elements exist.
 */
function updateAttendanceSummary() {
    const buttons = Array.from(
        document.querySelectorAll('#attendanceSheet tbody [id^="btn-"]')
    );

    const total = buttons.length;
    const present = buttons.filter(
        button => button.dataset.status === 'Present'
    ).length;
    const absent = buttons.filter(
        button => button.dataset.status === 'Absent'
    ).length;
    const rate = total ? Math.round((present / total) * 100) : 0;

    const totalElement = document.getElementById('attTotalStudents');
    const presentElement = document.getElementById('attPresentCount');
    const absentElement = document.getElementById('attAbsentCount');
    const rateElement = document.getElementById('attRate');

    if (totalElement) totalElement.textContent = total;
    if (presentElement) presentElement.textContent = present;
    if (absentElement) absentElement.textContent = absent;
    if (rateElement) rateElement.textContent = `${rate}%`;
}

/**
 * Save attendance for all students displayed in the sheet.
 */
async function submitAttendance(courseId, sessionDate, timetableId) {
    const buttons = Array.from(
        document.querySelectorAll('#attendanceSheet tbody [id^="btn-"]')
    );

    if (buttons.length === 0) {
        showAttendanceError('There are no students to submit attendance for.');
        return;
    }

    const submitButton = document.getElementById('submitAttendanceBtn');

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Saving...';
    }

    const records = buttons.map(button => {
        const studentId = Number(button.id.replace('btn-', ''));
        const noteInput = document.getElementById(`note-${studentId}`);

        return {
            studentId,
            timetableId: timetableId == null ? null : Number(timetableId),
            sessionDate,
            status: button.dataset.status,
            notes: noteInput ? noteInput.value.trim() : ''
        };
    });

    try {
        await api.post('/attendance/bulk', { records });

        if (typeof showToast === 'function') {
            showToast(
                `Attendance saved for ${records.length} students.`,
                'success'
            );
        } else {
            alert(`Attendance saved for ${records.length} students.`);
        }

        // Reload the sheet so saved statuses and notes are reflected.
        await loadAttendanceSheet();
    } catch (error) {
        console.error('Failed to save attendance:', error);
        showAttendanceError(
            'Failed to save attendance. Please check the server and try again.'
        );
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = 'Submit Attendance';
        }
    }
}

/**
 * Display an error using the existing toast helper when available.
 */
function showAttendanceError(message) {
    if (typeof showToast === 'function') {
        showToast(message, 'error');
    } else {
        console.error(message);
    }
}

/**
 * Escape text before placing API values into HTML.
 */
function escapeAttendanceText(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

/**
 * Escape values used inside HTML attributes.
 */
function escapeAttendanceAttribute(value) {
    return escapeAttendanceText(value);
}

// Make functions available to the HTML onclick handlers.
window.loadAttendanceCourses = loadAttendanceCourses;
window.loadAttendanceSheet = loadAttendanceSheet;
window.renderAttendanceSheet = renderAttendanceSheet;
window.cycleStatus = cycleStatus;
window.markAll = markAll;
window.submitAttendance = submitAttendance;

// Start the page once the HTML is ready.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAttendancePage);
} else {
    initAttendancePage();
}
