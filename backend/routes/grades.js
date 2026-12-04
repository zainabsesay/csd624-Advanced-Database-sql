
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// GET /api/grades/assessments/:courseId
router.get('/assessments/:courseId', async (req, res) => {
  const courseId = Number(req.params.courseId);

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return res.status(400).json({ error: 'Invalid course ID' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('courseId', sql.Int, courseId)
      .query(`
        SELECT AssessmentID, CourseID, AssessmentName,
               AssessmentType, Maxmarks, Weighting, DueDate
        FROM Assessments
        WHERE CourseID = @courseId
        ORDER BY DueDate, AssessmentName;
      `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Load assessments:', err.message);
    res.status(500).json({ error: 'Failed to load assessments' });
  }
});

// GET /api/grades?courseId=1&assessmentId=1
router.get('/', async (req, res) => {
  const courseId = Number(req.query.courseId);
  const assessmentId = Number(req.query.assessmentId);

  if (!Number.isInteger(courseId) || courseId <= 0 ||
      !Number.isInteger(assessmentId) || assessmentId <= 0) {
    return res.status(400).json({
      error: 'Valid courseId and assessmentId are required'
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('courseId', sql.Int, courseId)
      .input('assessmentId', sql.Int, assessmentId)
      .query(`
        SELECT
          e.EnrolmentID,
          s.StudentID,
          s.StudentNumber,
          s.FirstName,
          s.LastName,
          g.GradeID,
          g.MarksObtained,
          g.Comments
        FROM Enrolments e
        INNER JOIN Students s ON s.StudentID = e.StudentID
        INNER JOIN Courses c ON c.CourseID = e.CourseID
        LEFT JOIN Grades g
          ON g.EnrolmentID = e.EnrolmentID
          AND g.AssessmentID = @assessmentId
        WHERE e.CourseID = @courseId
          AND e.Status = 'Active'
          AND c.IsActive = 1
        ORDER BY s.LastName, s.FirstName;

        SELECT Maxmarks
        FROM Assessments
        WHERE AssessmentID = @assessmentId
          AND CourseID = @courseId;
      `);

    const assessment = result.recordsets[1][0];

    if (!assessment) {
      return res.status(404).json({ error: 'Assessment not found for this course' });
    }

    res.json({
      maxMarks: assessment.Maxmarks,
      students: result.recordsets[0]
    });
  } catch (err) {
    console.error('Load grades:', err.message);
    res.status(500).json({ error: 'Failed to load grades' });
  }
});

// POST /api/grades
// Body: { enrolmentId, assessmentId, marksObtained, comments }
router.post('/', async (req, res) => {
  const { enrolmentId, assessmentId, marksObtained, comments } = req.body;

  const enrolId = Number(enrolmentId);
  const assessId = Number(assessmentId);
  const marks = Number(marksObtained);

  if (!Number.isInteger(enrolId) || enrolId <= 0 ||
      !Number.isInteger(assessId) || assessId <= 0 ||
      marksObtained === undefined || marksObtained === null ||
      !Number.isFinite(marks) || marks < 0) {
    return res.status(400).json({ error: 'Valid enrolment, assessment and marks are required' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('enrolmentId', sql.Int, enrolId)
      .input('assessmentId', sql.Int, assessId)
      .input('marks', sql.Decimal(10, 2), marks)
      .input('comments', sql.NVarChar(sql.MAX), comments || null)
      .query(`
        IF NOT EXISTS (
          SELECT 1
          FROM Enrolments e
          INNER JOIN Assessments a ON a.CourseID = e.CourseID
          WHERE e.EnrolmentID = @enrolmentId
            AND a.AssessmentID = @assessmentId
            AND e.Status = 'Active'
        )
        BEGIN
          SELECT 'INVALID' AS Result;
        END
        ELSE IF @marks > (
          SELECT Maxmarks FROM Assessments
          WHERE AssessmentID = @assessmentId
        )
        BEGIN
          SELECT 'TOO_HIGH' AS Result;
        END
        ELSE IF EXISTS (
          SELECT 1 FROM Grades
          WHERE EnrolmentID = @enrolmentId
            AND AssessmentID = @assessmentId
        )
        BEGIN
          UPDATE Grades
          SET MarksObtained = @marks,
              Comments = @comments,
              GradedAt = SYSDATETIME()
          WHERE EnrolmentID = @enrolmentId
            AND AssessmentID = @assessmentId;

          SELECT 'UPDATED' AS Result;
        END
        ELSE
        BEGIN
          INSERT INTO Grades
            (EnrolmentID, AssessmentID, MarksObtained, Comments, GradedAt)
          VALUES
            (@enrolmentId, @assessmentId, @marks, @comments, SYSDATETIME());

          SELECT 'INSERTED' AS Result;
        END;
      `);

    const status = result.recordset[0].Result;

    if (status === 'INVALID') {
      return res.status(400).json({ error: 'Enrolment and assessment do not match' });
    }
    if (status === 'TOO_HIGH') {
      return res.status(400).json({ error: 'Marks cannot exceed the assessment maximum' });
    }

    res.json({ message: status === 'UPDATED' ? 'Grade updated' : 'Grade saved' });
  } catch (err) {
    console.error('Save grade:', err.message);
    res.status(500).json({ error: 'Failed to save grade' });
  }
});

// GET /api/grades/distribution
router.get('/distribution', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        CASE
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 70 THEN 'A'
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 60 THEN 'B'
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 50 THEN 'C'
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 40 THEN 'D'
          ELSE 'F'
        END AS GradeBand,
        COUNT(*) AS Total
      FROM Grades g
      INNER JOIN Assessments a ON a.AssessmentID = g.AssessmentID
      WHERE a.Maxmarks > 0
      GROUP BY
        CASE
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 70 THEN 'A'
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 60 THEN 'B'
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 50 THEN 'C'
          WHEN g.MarksObtained * 100.0 / NULLIF(a.Maxmarks, 0) >= 40 THEN 'D'
          ELSE 'F'
        END
      ORDER BY GradeBand;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Grade distribution:', err.message);
    res.status(500).json({ error: 'Failed to load grade distribution' });
  }
});

module.exports = router;
