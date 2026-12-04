
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// GET /api/attendance?courseId=1&date=2026-10-21
router.get('/', async (req, res) => {
  const courseId = Number(req.query.courseId);
  const date = req.query.date;

  if (!Number.isInteger(courseId) || courseId <= 0 || !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Valid courseId and date are required' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('courseId', sql.Int, courseId)
      .input('sessionDate', sql.Date, date)
      .query(`
        SELECT TOP 1 CourseName
        FROM Courses
        WHERE CourseID = @courseId;

        SELECT
          s.StudentID, s.StudentNumber, s.FirstName, s.LastName
        FROM Enrolments e
        INNER JOIN Students s ON s.StudentID = e.StudentID
        WHERE e.CourseID = @courseId
          AND e.Status = 'Active'
        ORDER BY s.LastName, s.FirstName;

        SELECT a.StudentID, a.Status, a.Notes
        FROM Attendance a
        INNER JOIN Timetable t ON t.TimetableID = a.TimetableID
        WHERE t.CourseID = @courseId
          AND a.SessionDate = @sessionDate;
      `);

    if (!result.recordsets[0][0]) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({
      courseName: result.recordsets[0][0].CourseName,
      students: result.recordsets[1],
      existing: result.recordsets[2]
    });
  } catch (err) {
    console.error('Load attendance:', err.message);
    res.status(500).json({ error: 'Failed to load attendance' });
  }
});

// POST /api/attendance/bulk
// Body: { timetableId, sessionDate, records: [{ studentId, status, notes }] }
router.post('/bulk', async (req, res) => {
  const { timetableId, sessionDate, records } = req.body;
  const timetable = Number(timetableId);

  const allowedStatuses = ['Present', 'Late', 'Absent', 'Excused'];

  if (!Number.isInteger(timetable) || timetable <= 0 ||
      !sessionDate || !/^\d{4}-\d{2}-\d{2}$/.test(sessionDate) ||
      !Array.isArray(records)) {
    return res.status(400).json({
      error: 'timetableId, sessionDate and records are required'
    });
  }

  if (records.some(r =>
    !Number.isInteger(Number(r.studentId)) ||
    Number(r.studentId) <= 0 ||
    !allowedStatuses.includes(r.status)
  )) {
    return res.status(400).json({ error: 'Each record needs a valid studentId and status' });
  }

  const transaction = new sql.Transaction(await poolPromise);

  try {
    await transaction.begin();

    for (const record of records) {
      const request = new sql.Request(transaction);
      await request
        .input('timetableId', sql.Int, timetable)
        .input('studentId', sql.Int, Number(record.studentId))
        .input('sessionDate', sql.Date, sessionDate)
        .input('status', sql.NVarChar, record.status)
        .input('notes', sql.NVarChar(sql.MAX), record.notes || null)
        .query(`
          IF NOT EXISTS (
            SELECT 1 FROM Timetable
            WHERE TimetableID = @timetableId
          )
            THROW 50001, 'Timetable session not found', 1;

          IF NOT EXISTS (
            SELECT 1
            FROM Timetable t
            INNER JOIN Enrolments e ON e.CourseID = t.CourseID
            WHERE t.TimetableID = @timetableId
              AND e.StudentID = @studentId
              AND e.Status = 'Active'
          )
            THROW 50002, 'Student is not actively enrolled in this course', 1;

          IF EXISTS (
            SELECT 1 FROM Attendance
            WHERE TimetableID = @timetableId
              AND StudentID = @studentId
              AND SessionDate = @sessionDate
          )
          BEGIN
            UPDATE Attendance
            SET Status = @status, Notes = @notes,
                RecordedAt = SYSDATETIME()
            WHERE TimetableID = @timetableId
              AND StudentID = @studentId
              AND SessionDate = @sessionDate;
          END
          ELSE
          BEGIN
            INSERT INTO Attendance
              (StudentID, TimetableID, SessionDate, Status, Notes, RecordedAt)
            VALUES
              (@studentId, @timetableId, @sessionDate, @status, @notes, SYSDATETIME());
          END;
        `);
    }

    await transaction.commit();
    res.json({ message: 'Attendance saved successfully', count: records.length });
  } catch (err) {
    await transaction.rollback();
    console.error('Save attendance:', err.message);
    res.status(500).json({ error: 'Failed to save attendance' });
  }
});

module.exports = router;
