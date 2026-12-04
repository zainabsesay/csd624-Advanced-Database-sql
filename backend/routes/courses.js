
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// GET /api/courses
// Get active courses and their enrolment counts
router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        c.CourseID,
        c.CourseCode,
        c.CourseName,
        c.Level,
        c.Semester,
        c.Credits,
        c.MaxStudents,
        c.IsActive,
        COUNT(e.EnrolmentID) AS EnrolledCount
      FROM Courses c
      LEFT JOIN Enrolments e
        ON e.CourseID = c.CourseID
        AND e.Status = 'Active'
      WHERE c.IsActive = 1
      GROUP BY
        c.CourseID,
        c.CourseCode,
        c.CourseName,
        c.Level,
        c.Semester,
        c.Credits,
        c.MaxStudents,
        c.IsActive
      ORDER BY c.CourseCode;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching courses:', err);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// POST /api/courses
// Create a course
router.post('/', async (req, res) => {
  const {
    courseCode,
    courseName,
    level,
    semester,
    credits,
    maxStudents
  } = req.body;

  if (!courseCode || !courseName) {
    return res.status(400).json({
      error: 'Course code and course name are required'
    });
  }

  try {
    const pool = await poolPromise;

    const result = await pool.request()
      .input('courseCode', sql.VarChar(20), courseCode)
      .input('courseName', sql.NVarChar(150), courseName)
      .input('level', sql.Int, level || null)
      .input('semester', sql.TinyInt, semester || null)
      .input('credits', sql.Int, credits || null)
      .input('maxStudents', sql.Int, maxStudents || null)
      .query(`
        INSERT INTO Courses
          (CourseCode, CourseName, Level, Semester,
           Credits, MaxStudents, IsActive)
        OUTPUT INSERTED.*
        VALUES
          (@courseCode, @courseName, @level, @semester,
           @credits, @maxStudents, 1);
      `);

    res.status(201).json({
      message: 'Course created successfully',
      course: result.recordset[0]
    });
  } catch (err) {
    console.error('Error creating course:', err);
    res.status(500).json({
      error: 'Failed to create course',
      details: err.message
    });
  }
});

// PUT /api/courses/:id
// Update course details
router.put('/:id', async (req, res) => {
  const courseId = Number(req.params.id);
  const {
    courseCode,
    courseName,
    level,
    semester,
    credits,
    maxStudents
  } = req.body;

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return res.status(400).json({ error: 'Invalid course ID' });
  }

  try {
    const pool = await poolPromise;

    const result = await pool.request()
      .input('courseId', sql.Int, courseId)
      .input('courseCode', sql.VarChar(20), courseCode)
      .input('courseName', sql.NVarChar(150), courseName)
      .input('level', sql.Int, level ?? null)
      .input('semester', sql.TinyInt, semester ?? null)
      .input('credits', sql.Int, credits ?? null)
      .input('maxStudents', sql.Int, maxStudents ?? null)
      .query(`
        UPDATE Courses
        SET CourseCode = @courseCode,
            CourseName = @courseName,
            Level = @level,
            Semester = @semester,
            Credits = @credits,
            MaxStudents = @maxStudents
        WHERE CourseID = @courseId;

        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (result.recordset[0].affectedRows === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({ message: 'Course updated successfully' });
  } catch (err) {
    console.error('Error updating course:', err);
    res.status(500).json({
      error: 'Failed to update course',
      details: err.message
    });
  }
});

module.exports = router;
