USE StudentManagementDB;
GO

-- ============================================================
-- STEP 6: DELETE Examples
-- ============================================================

-- 6.1 Delete a specific grade record
DELETE FROM Grades
WHERE GradeID = 4;

-- 6.2 Delete an enrolment and its grades (correct dependency order)
 BEGIN TRANSACTION;
-- Delete child records first
DELETE FROM Grades
WHERE EnrolmentID = 8;

-- Then delete the enrolment
DELETE FROM Enrolments
WHERE EnrolmentID = 8;

SELECT @@ROWCOUNT AS rows_deleted;
COMMIT TRANSACTION;

-- 6.3 Delete withdrawn students from a past academic year
-- (check no grades exist first)
DELETE FROM Enrolments
WHERE Status = 'Withdrawn'
AND AcademicYear = '2022/2023'
AND NOT EXISTS (
SELECT 1 FROM Grades g
WHERE g.EnrolmentID = Enrolments.EnrolmentID
);

-- 6.4 PREFERRED: Soft delete (set flag instead of physical deletion)
-- Preserves historical data and audit trail
UPDATE Students
SET Status = 'Withdrawn'
WHERE StudentNumber = 'STU-2024-008';

-- 6.5 Verify deletions
SELECT COUNT(*) AS total_grades FROM Grades;
SELECT COUNT(*) AS total_enrolments FROM Enrolments;
SELECT COUNT(*) AS active_students FROM Students WHERE Status = 'Active';