
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// ============================================
// GET /api/students/stats
// Dashboard KPI totals
// ============================================

router.get('/stats', async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                (
                    SELECT COUNT(*)
                    FROM Students
                    WHERE Status = 'Active'
                ) AS totalStudents,

                (
                    SELECT COUNT(*)
                    FROM Courses
                    WHERE IsActive = 1
                ) AS activeCourses,

                (
                    SELECT COUNT(*)
                    FROM Enrolments
                    WHERE Status = 'Active'
                ) AS totalEnrolments,

                (
                    SELECT COUNT(*)
                    FROM (
                        SELECT e.StudentID
                        FROM Enrolments e
                        JOIN Grades g
                            ON g.EnrolmentID = e.EnrolmentID
                        JOIN Assessments a
                            ON a.AssessmentID = g.AssessmentID
                        WHERE e.Status = 'Active'
                        GROUP BY e.StudentID
                        HAVING
                            SUM(g.MarksObtained * a.Weighting / 100.0)
                            / NULLIF(SUM(a.Weighting / 100.0), 0) < 50
                    ) AS AtRiskStudents
                ) AS atRiskCount;
        `);

        res.json(result.recordset[0]);

    } catch (err) {
        console.error('Dashboard statistics error:', err);

        res.status(500).json({
            error: 'Failed to load dashboard statistics'
        });
    }
});

// ============================================
// GET /api/students
// Paginated and filtered student list
// ============================================

router.get('/', async (req, res) => {
    const {
        page = 1,
        limit = 15,
        search = '',
        departmentId,
        level,
        status
    } = req.query;

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
        !Number.isInteger(pageNumber) ||
        pageNumber < 1 ||
        !Number.isInteger(pageSize) ||
        pageSize < 1 ||
        pageSize > 100
    ) {
        return res.status(400).json({
            error: 'Invalid page or limit'
        });
    }

    if (
        departmentId &&
        (!Number.isInteger(Number(departmentId)) ||
            Number(departmentId) < 1)
    ) {
        return res.status(400).json({
            error: 'Invalid department ID'
        });
    }

    const offset = (pageNumber - 1) * pageSize;

    try {
        const pool = await poolPromise;
        const request = pool.request();

        request.input('offset', sql.Int, offset);
        request.input('limit', sql.Int, pageSize);
        request.input('search', sql.NVarChar, `%${search}%`);

        let where = `
            WHERE (
                s.FirstName LIKE @search
                OR s.LastName LIKE @search
                OR s.StudentNumber LIKE @search
                OR s.Email LIKE @search
            )
        `;

        if (departmentId) {
            request.input('deptId', sql.Int, Number(departmentId));
            where += ' AND s.DepartmentID = @deptId';
        }

        if (level) {
            request.input('level', sql.NVarChar, level);
            where += ' AND s.ProgrammeLevel = @level';
        }

        if (status) {
            request.input('status', sql.NVarChar, status);
            where += ' AND s.Status = @status';
        }

        const result = await request.query(`
            SELECT
                s.StudentID,
                s.StudentNumber,
                s.FirstName,
                s.LastName,
                s.Email,
                s.ProgrammeLevel,
                s.Status,
                s.DepartmentID,
                d.DeptCode
            FROM Students s
            JOIN Departments d
                ON d.DepartmentID = s.DepartmentID
            ${where}
            ORDER BY s.LastName, s.FirstName
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY;

            SELECT COUNT(*) AS total
            FROM Students s
            ${where};
        `);

        const total = result.recordsets[1][0].total;

        res.json({
            students: result.recordsets[0],
            total,
            page: pageNumber,
            pages: Math.ceil(total / pageSize)
        });

    } catch (err) {
        console.error('Load students error:', err);

        res.status(500).json({
            error: 'Failed to load students'
        });
    }
});

// ============================================
// PATCH /api/students/:id/status
// Update a student's status
// ============================================

router.patch('/:id/status', async (req, res) => {
    const studentId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(studentId) || studentId < 1) {
        return res.status(400).json({
            error: 'Invalid student ID'
        });
    }

    const allowedStatuses = [
        'Active',
        'Graduated',
        'Inactive'
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            error: 'Invalid student status'
        });
    }

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input('studentId', sql.Int, studentId)
            .input('status', sql.NVarChar, status)
            .query(`
                UPDATE Students
                SET Status = @status
                WHERE StudentID = @studentId;
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                error: 'Student not found'
            });
        }

        res.json({
            message: 'Student status updated successfully'
        });

    } catch (err) {
        console.error('Update student status error:', err);

        res.status(500).json({
            error: 'Failed to update student status'
        });
    }
});

// ============================================
// GET /api/students/:id
// Retrieve one student
// ============================================

router.get('/:id', async (req, res) => {
    const studentId = Number(req.params.id);

    if (!Number.isInteger(studentId) || studentId < 1) {
        return res.status(400).json({
            error: 'Invalid student ID'
        });
    }

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input('id', sql.Int, studentId)
            .query(`
                SELECT *
                FROM Students
                WHERE StudentID = @id;
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                error: 'Student not found'
            });
        }

        res.json(result.recordset[0]);

    } catch (err) {
        console.error('Get student error:', err);

        res.status(500).json({
            error: 'Failed to retrieve student'
        });
    }
});

// ============================================
// POST /api/students
// Create a new student
// Gender accepts Male/Female and stores M/F
// ============================================

router.post('/', async (req, res) => {
    const {
        StudentNumber,
        FirstName,
        LastName,
        DateOfBirth,
        Gender,
        Email,
        Phone,
        DepartmentID,
        EnrolmentYear,
        ProgrammeLevel,
        Address
    } = req.body;

    if (
        !StudentNumber?.trim() ||
        !FirstName?.trim() ||
        !LastName?.trim() ||
        !DepartmentID ||
        !EnrolmentYear ||
        !ProgrammeLevel?.trim()
    ) {
        return res.status(400).json({
            error: 'Please provide all required student details'
        });
    }

    if (
        !Number.isInteger(Number(DepartmentID)) ||
        Number(DepartmentID) < 1 ||
        !Number.isInteger(Number(EnrolmentYear)) ||
        Number(EnrolmentYear) < 1900
    ) {
        return res.status(400).json({
            error: 'Invalid department ID or enrolment year'
        });
    }

    // Convert the selected gender to the CHAR(1) database value.
    const genderValue = {
        Male: 'M',
        Female: 'F'
    }[Gender];

    if (!genderValue) {
        return res.status(400).json({
            error: 'Gender must be Male or Female'
        });
    }

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input('sn', sql.VarChar, StudentNumber.trim())
            .input('fn', sql.NVarChar, FirstName.trim())
            .input('ln', sql.NVarChar, LastName.trim())
            .input('dob', sql.Date, DateOfBirth || null)
            .input('g', sql.Char, genderValue)
            .input('em', sql.NVarChar, Email?.trim() || null)
            .input('ph', sql.VarChar, Phone?.trim() || null)
            .input('did', sql.Int, Number(DepartmentID))
            .input('ey', sql.Int, Number(EnrolmentYear))
            .input('pl', sql.NVarChar, ProgrammeLevel.trim())
            .input('address', sql.NVarChar, Address?.trim() || null)
            .query(`
                INSERT INTO Students (
                    StudentNumber,
                    FirstName,
                    LastName,
                    DateOfBirth,
                    Gender,
                    Email,
                    Phone,
                    DepartmentID,
                    EnrolmentYear,
                    ProgrammeLevel,
                    Address
                )
                OUTPUT INSERTED.StudentID
                VALUES (
                    @sn,
                    @fn,
                    @ln,
                    @dob,
                    @g,
                    @em,
                    @ph,
                    @did,
                    @ey,
                    @pl,
                    @address
                );
            `);

        res.status(201).json({
            message: 'Student created successfully',
            StudentID: result.recordset[0].StudentID
        });

    } catch (err) {
        console.error('Create student error:', err);

        if (err.number === 2627 || err.number === 2601) {
            return res.status(409).json({
                error: 'A student with this student number already exists'
            });
        }

        res.status(500).json({
            error: 'Failed to create student'
        });
    }
});

// ============================================
// PUT /api/students/:id
// Update an existing student
// Gender accepts Male/Female and stores M/F
// ============================================

router.put('/:id', async (req, res) => {
    const studentId = Number(req.params.id);

    if (!Number.isInteger(studentId) || studentId < 1) {
        return res.status(400).json({
            error: 'Invalid student ID'
        });
    }

    const {
        StudentNumber,
        FirstName,
        LastName,
        DateOfBirth,
        Gender,
        Email,
        Phone,
        DepartmentID,
        EnrolmentYear,
        ProgrammeLevel,
        Address
    } = req.body;

    if (
        !StudentNumber?.trim() ||
        !FirstName?.trim() ||
        !LastName?.trim() ||
        !DepartmentID ||
        !EnrolmentYear ||
        !ProgrammeLevel?.trim()
    ) {
        return res.status(400).json({
            error: 'Please provide all required student details'
        });
    }

    if (
        !Number.isInteger(Number(DepartmentID)) ||
        Number(DepartmentID) < 1 ||
        !Number.isInteger(Number(EnrolmentYear)) ||
        Number(EnrolmentYear) < 1900
    ) {
        return res.status(400).json({
            error: 'Invalid department ID or enrolment year'
        });
    }

    // Convert the selected gender to the CHAR(1) database value.
    const genderValue = {
        Male: 'M',
        Female: 'F'
    }[Gender];

    if (!genderValue) {
        return res.status(400).json({
            error: 'Gender must be Male or Female'
        });
    }

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input('id', sql.Int, studentId)
            .input('sn', sql.VarChar, StudentNumber.trim())
            .input('fn', sql.NVarChar, FirstName.trim())
            .input('ln', sql.NVarChar, LastName.trim())
            .input('dob', sql.Date, DateOfBirth || null)
            .input('g', sql.Char, genderValue)
            .input('em', sql.NVarChar, Email?.trim() || null)
            .input('ph', sql.VarChar, Phone?.trim() || null)
            .input('did', sql.Int, Number(DepartmentID))
            .input('ey', sql.Int, Number(EnrolmentYear))
            .input('pl', sql.NVarChar, ProgrammeLevel.trim())
            .input('address', sql.NVarChar, Address?.trim() || null)
            .query(`
                UPDATE Students
                SET
                    StudentNumber = @sn,
                    FirstName = @fn,
                    LastName = @ln,
                    DateOfBirth = @dob,
                    Gender = @g,
                    Email = @em,
                    Phone = @ph,
                    DepartmentID = @did,
                    EnrolmentYear = @ey,
                    ProgrammeLevel = @pl,
                    Address = @address
                WHERE StudentID = @id;
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                error: 'Student not found'
            });
        }

        res.json({
            message: 'Student updated successfully'
        });

    } catch (err) {
        console.error('Update student error:', err);

        if (err.number === 2627 || err.number === 2601) {
            return res.status(409).json({
                error: 'A student with this student number already exists'
            });
        }

        res.status(500).json({
            error: 'Failed to update student'
        });
    }
});

// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;
