
/* =====================================================
   STUDENTS MODULE
   Requires the existing API helper: api.get/post/put
===================================================== */

let currentPage = 1;
const PAGE_SIZE = 15;
let editingStudentId = null;
let studentSearchTimer = null;
let studentToastTimer = null;

function getElement(id) {
    return document.getElementById(id);
}

/* -------------------- Notifications -------------------- */

function showToast(message, type = 'info') {
    const toast = getElement('studentToast');

    // Use the application's existing toast if available.
    if (!toast && typeof window.showToast === 'function') {
        window.showToast(message, type);
        return;
    }

    if (!toast) {
        alert(message);
        return;
    }

    toast.textContent = message;
    toast.className = `student-toast ${type}`;
    toast.hidden = false;

    clearTimeout(studentToastTimer);
    studentToastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 4000);
}

function showStudentLoadError(message) {
    const table = getElement('studentsTable');

    if (table) {
        table.innerHTML = `
            <div class="table-message" style="color:#b91c1c">
                ${escapeHtml(message)}
                <br><br>
                <button type="button"
                    class="student-btn student-btn-secondary"
                    onclick="loadStudents()">
                    Try Again
                </button>
            </div>
        `;
    }

    const count = getElement('studentCount');
    if (count) count.textContent = 'Could not load student records.';
}

/* -------------------- Helpers -------------------- */

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function getDepartmentId(department) {
    return department.DepartmentID ??
        department.departmentId ??
        department.id;
}

function getDepartmentLabel(department) {
    const code = department.DeptCode ??
        department.DepartmentCode ??
        department.Code ??
        department.code ??
        '';

    const name = department.DepartmentName ??
        department.DeptName ??
        department.Name ??
        department.name ??
        '';

    if (code && name) return `${code} - ${name}`;
    return code || name || `Department ${getDepartmentId(department)}`;
}

function getResponseArray(response, key) {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.data)) return response.data;
    return [];
}

function requireApi() {
    if (!window.api ||
        typeof window.api.get !== 'function' ||
        typeof window.api.post !== 'function') {
        throw new Error(
            'API helper not available. Check that api.js loads before students.js.'
        );
    }
}

/* -------------------- Initialisation -------------------- */

async function initStudentsPage() {
    if (!getElement('studentsPage')) return;

    try {
        requireApi();
        await loadDepartmentsFilter();
        await loadStudents();
    } catch (error) {
        console.error('Students page initialisation failed:', error);
        showStudentLoadError(
            error.message || 'Unable to initialise the Students page.'
        );
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStudentsPage);
} else {
    initStudentsPage();
}

/* -------------------- Department dropdowns -------------------- */

async function loadDepartmentsFilter() {
    requireApi();

    const filterDepartment = getElement('filterDept');
    const formDepartment = getElement('fDepartment');

    if (formDepartment) {
        formDepartment.innerHTML =
            '<option value="">Loading departments...</option>';
    }

    const response = await window.api.get('/departments');
    const departments = getResponseArray(response, 'departments');

    if (filterDepartment) {
        filterDepartment.innerHTML =
            '<option value="">All Departments</option>';
    }

    if (formDepartment) {
        formDepartment.innerHTML =
            '<option value="">Select Department</option>';
    }

    departments.forEach(department => {
        const id = getDepartmentId(department);
        if (id == null) return;

        const label = getDepartmentLabel(department);

        if (filterDepartment) {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = label;
            filterDepartment.appendChild(option);
        }

        if (formDepartment) {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = label;
            formDepartment.appendChild(option);
        }
    });

    if (departments.length === 0) {
        console.warn('No departments were returned by /departments.');
        if (formDepartment) {
            formDepartment.innerHTML =
                '<option value="">No departments available</option>';
        }
    }
}

/* -------------------- Search and filters -------------------- */

function debouncedStudentSearch() {
    clearTimeout(studentSearchTimer);

    studentSearchTimer = setTimeout(() => {
        currentPage = 1;
        loadStudents();
    }, 350);
}

function searchStudents() {
    currentPage = 1;
    return loadStudents();
}

function filterStudents() {
    currentPage = 1;
    return loadStudents();
}

/* -------------------- Load students -------------------- */

async function loadStudents() {
    requireApi();

    const table = getElement('studentsTable');
    const count = getElement('studentCount');

    if (table) {
        table.innerHTML =
            '<div class="table-message">Loading students...</div>';
    }

    const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(PAGE_SIZE)
    });

    const search = getElement('searchInput')?.value.trim() || '';
    const departmentId = getElement('filterDept')?.value || '';
    const level = getElement('filterLevel')?.value || '';
    const status = getElement('filterStatus')?.value || '';

    if (search) params.set('search', search);
    if (departmentId) params.set('departmentId', departmentId);
    if (level) params.set('level', level);
    if (status) params.set('status', status);

    try {
        const response = await window.api.get(
            `/students?${params.toString()}`
        );

        const students = getResponseArray(response, 'students');
        const total = Number(response?.total ?? students.length);
        const page = Number(response?.page ?? currentPage);
        const pages = Number(
            response?.pages ?? Math.ceil(total / PAGE_SIZE)
        );

        currentPage = page || 1;

        if (count) {
            count.textContent =
                `Showing ${students.length} of ${total} students`;
        }

        renderStudentsTable(students);
        renderPagination(total, currentPage, pages);

    } catch (error) {
        console.error('Failed to load students:', error);
        showStudentLoadError(
            error.message ||
            'Unable to load students. Check the backend connection.'
        );
        showToast('Unable to load students.', 'error');
    }
}

/* -------------------- Render student table -------------------- */

function renderStudentsTable(students) {
    const container = getElement('studentsTable');
    if (!container) return;

    if (!students.length) {
        container.innerHTML =
            '<div class="table-message">No students found.</div>';
        return;
    }

    const rows = students.map(student => {
        const id = Number(student.StudentID);
        const status = String(student.Status || 'Unknown');

        let statusClass = 'status-other';
        if (status.toLowerCase() === 'active') {
            statusClass = '';
        } else if (status.toLowerCase() === 'inactive') {
            statusClass = 'status-inactive';
        }

        const studentName =
            `${student.FirstName || ''} ${student.LastName || ''}`.trim();

        return `
            <tr>
                <td><strong>${escapeHtml(student.StudentNumber)}</strong></td>
                <td>
                    <strong>${escapeHtml(studentName)}</strong>
                    <br>
                    <small>${escapeHtml(student.Email || '')}</small>
                </td>
                <td>${escapeHtml(student.ProgrammeLevel || '')}</td>
                <td>${escapeHtml(student.DeptCode || student.DepartmentName || '')}</td>
                <td>
                    <span class="status-pill ${statusClass}">
                        ${escapeHtml(status)}
                    </span>
                </td>
                <td>
                    <button type="button"
                        class="student-btn student-btn-secondary"
                        onclick="openEditStudent(${Number.isFinite(id) ? id : 0})">
                        Edit
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    container.innerHTML = `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Student Number</th>
                        <th>Name / Email</th>
                        <th>Programme</th>
                        <th>Department</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

/* -------------------- Pagination -------------------- */

function renderPagination(total, page, pages) {
    const container = getElement('pagination');
    if (!container) return;

    if (!total || !pages || pages <= 1) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <button type="button"
            class="student-btn student-btn-secondary"
            ${page <= 1 ? 'disabled' : ''}
            onclick="changePage(${page - 1})">
            Previous
        </button>

        <span>Page ${page} of ${pages}</span>

        <button type="button"
            class="student-btn student-btn-secondary"
            ${page >= pages ? 'disabled' : ''}
            onclick="changePage(${page + 1})">
            Next
        </button>
    `;
}

function changePage(page) {
    const requestedPage = Number(page);

    if (!Number.isInteger(requestedPage) || requestedPage < 1) return;

    currentPage = requestedPage;
    loadStudents();
}

/* -------------------- Modal open / close -------------------- */

function openAddStudentModal() {
    editingStudentId = null;

    const modal = getElement('studentModal');
    const form = getElement('studentForm');

    if (!modal) {
        console.error('Could not find #studentModal in the page.');
        showToast(
            'Student form is missing from the HTML. Check the studentModal element.',
            'error'
        );
        return;
    }

    if (form) form.reset();

    const title = getElement('modalTitle');
    const year = getElement('fEnrolYear');
    const saveButton = getElement('saveBtn');

    if (title) title.textContent = 'Add New Student';
    if (year) year.value = new Date().getFullYear();
    if (saveButton) {
        saveButton.disabled = false;
        saveButton.textContent = 'Save Student';
    }

    modal.style.display = 'flex';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeStudentModal() {
    const modal = getElement('studentModal');

    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }

    document.body.style.overflow = '';
    editingStudentId = null;
}

/* Close the modal with Escape. */
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        closeStudentModal();
    }
});

/* -------------------- Edit student -------------------- */

async function openEditStudent(studentId) {
    requireApi();

    editingStudentId = Number(studentId);

    try {
        const student = await window.api.get(
            `/students/${encodeURIComponent(studentId)}`
        );

        const fields = {
            fFirstName: student.FirstName,
            fLastName: student.LastName,
            fStudentNumber: student.StudentNumber,
            fGender: student.Gender,
            fEmail: student.Email,
            fPhone: student.Phone,
            fDepartment: student.DepartmentID,
            fProgramme: student.ProgrammeLevel,
            fEnrolYear: student.EnrolmentYear,
            fAddress: student.Address
        };

        Object.entries(fields).forEach(([id, value]) => {
            const element = getElement(id);
            if (element) element.value = value ?? '';
        });

        const dob = getElement('fDateOfBirth');
        if (dob) {
            dob.value = student.DateOfBirth
                ? String(student.DateOfBirth).split('T')[0]
                : '';
        }

        const title = getElement('modalTitle');
        if (title) title.textContent = 'Edit Student';

        const modal = getElement('studentModal');
        if (!modal) throw new Error('Student modal not found.');

        modal.style.display = 'flex';
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';

    } catch (error) {
        console.error('Failed to load student details:', error);
        editingStudentId = null;
        showToast(
            error.message || 'Unable to load student details.',
            'error'
        );
    }
}

/* -------------------- Save student -------------------- */

async function saveStudent(event) {
    if (event) event.preventDefault();

    requireApi();

    const form = getElement('studentForm');
    const button = getElement('saveBtn');

    if (form && !form.reportValidity()) return;

    const departmentValue = getElement('fDepartment')?.value || '';
    const yearValue = getElement('fEnrolYear')?.value || '';

    const payload = {
        StudentNumber: getElement('fStudentNumber')?.value.trim() || '',
        FirstName: getElement('fFirstName')?.value.trim() || '',
        LastName: getElement('fLastName')?.value.trim() || '',
        DateOfBirth: getElement('fDateOfBirth')?.value || null,
        Gender: getElement('fGender')?.value || '',
        Email: getElement('fEmail')?.value.trim() || '',
        Phone: getElement('fPhone')?.value.trim() || '',
        DepartmentID: departmentValue ? Number(departmentValue) : null,
        ProgrammeLevel: getElement('fProgramme')?.value || '',
        EnrolmentYear: yearValue ? Number(yearValue) : null,
        Address: getElement('fAddress')?.value.trim() || ''
    };

    if (
        !payload.StudentNumber ||
        !payload.FirstName ||
        !payload.LastName ||
        !payload.DepartmentID ||
        !payload.ProgrammeLevel ||
        !payload.EnrolmentYear
    ) {
        showToast(
            'Please complete all required fields marked with *.',
            'error'
        );
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = 'Saving...';
    }

    try {
        if (editingStudentId !== null) {
            if (typeof window.api.put !== 'function') {
                throw new Error('The API helper does not support PUT requests.');
            }

            await window.api.put(
                `/students/${encodeURIComponent(editingStudentId)}`,
                payload
            );

            showToast('Student updated successfully.', 'success');

        } else {
            await window.api.post('/students', payload);
            showToast('Student added successfully.', 'success');
        }

        closeStudentModal();
        currentPage = 1;
        await loadStudents();

    } catch (error) {
        console.error('Failed to save student:', error);
        showToast(
            error.message ||
            'Unable to save student. Check the form and backend logs.',
            'error'
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = 'Save Student';
        }
    }
}

/* -------------------- Export CSV -------------------- */

function exportStudents() {
    const table = document.querySelector('#studentsTable table');

    if (!table) {
        showToast('There are no student records to export.', 'info');
        return;
    }

    const csvRows = Array.from(table.querySelectorAll('tr')).map(row => {
        const cells = Array.from(row.querySelectorAll('th, td'));

        // Exclude the Actions column.
        if (row.parentElement?.tagName === 'TBODY') {
            cells.pop();
        }

        return cells.map(cell => {
            const value = cell.innerText
                .replace(/"/g, '""')
                .replace(/\s+/g, ' ')
                .trim();

            return `"${value}"`;
        }).join(',');
    });

    const blob = new Blob(
        ['\uFEFF' + csvRows.join('\r\n')],
        { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'students.csv';

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

/* Make functions available to HTML onclick handlers. */
Object.assign(window, {
    openAddStudentModal,
    closeStudentModal,
    saveStudent,
    openEditStudent,
    loadStudents,
    loadDepartmentsFilter,
    searchStudents,
    filterStudents,
    debouncedStudentSearch,
    changePage,
    exportStudents
});
