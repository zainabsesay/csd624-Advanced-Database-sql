
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

router.get('/', async (req, res) => {
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(parsedLimit)
        ? Math.min(Math.max(parsedLimit, 1), 100)
        : 8;

    // Only allow known SQL sort directions.
    const order = String(req.query.order || 'desc').toLowerCase() === 'asc'
        ? 'ASC'
        : 'DESC';

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input('limit', sql.Int, limit)
            .query(`
                SELECT TOP (@limit)
                    e.*,
                    s.StudentNumber,
                    s.FirstName,
                    s.LastName,
                    c.CourseCode,
                    c.CourseName
                FROM Enrolments e
                LEFT JOIN Students s
                    ON s.StudentID = e.StudentID
                LEFT JOIN Courses c
                    ON c.CourseID = e.CourseID
                ORDER BY e.EnrolmentID ${order};
            `);

        res.json(result.recordset);
    } catch (err) {
        console.error('Get enrolments error:', err.message);

        res.status(500).json({
            error: 'Failed to load enrolments'
        });
    }
});


// POST /api/enrolments
// Enrol a student using the existing stored procedure.
router.post('/', async (req, res) => {
    const { studentNumber, courseId, academicYear, semester } = req.body;

    if (
        !studentNumber ||
        !Number.isInteger(Number(courseId)) ||
        Number(courseId) <= 0 ||
        !academicYear ||
        !Number.isInteger(Number(semester)) ||
        Number(semester) < 1 ||
        Number(semester) > 2
    ) {
        return res.status(400).json({
            error: 'Valid studentNumber, courseId, academicYear and semester are required'
        });
    }

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input('StudentNumber', sql.NVarChar, studentNumber)
            .input('CourseId', sql.Int, Number(courseId))
            .input('AcademicYear', sql.Char, academicYear)
            .input('Semester', sql.TinyInt, Number(semester))
            .query(`
                DECLARE @CourseCode VARCHAR(10);

                SELECT @CourseCode = CourseCode
                FROM Courses
                WHERE CourseID = @CourseId;

                IF @CourseCode IS NULL
                    THROW 50001, 'Course not found', 1;

                EXEC usp_EnrolStudent
                    @StudentNumber = @StudentNumber,
                    @CourseCode = @CourseCode,
                    @AcademicYear = @AcademicYear,
                    @Semester = @Semester;
            `);

        res.status(201).json({
            message: 'Enrolled successfully',
            result: result.recordset?.[0] || null
        });
    } catch (err) {
        console.error('Create enrolment error:', err.message);

        res.status(400).json({
            error: err.message || 'Enrolment failed'
        });
    }
});


// GET /api/enrolments/by-department
// Data for the dashboard department chart.
router.get('/by-department', async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                d.DeptCode,
                COUNT(e.EnrolmentID) AS Count
            FROM Enrolments e
            JOIN Courses c
                ON c.CourseID = e.CourseID
            JOIN Departments d
                ON d.DepartmentID = c.DepartmentID
            WHERE e.Status = 'Active'
            GROUP BY d.DeptCode
            ORDER BY Count DESC;
        `);

        res.json(result.recordset);
    } catch (err) {
        console.error('Enrolments by department error:', err.message);

        res.status(500).json({
            error: 'Failed to load enrolments by department'
        });
    }
});

module.exports = router;
