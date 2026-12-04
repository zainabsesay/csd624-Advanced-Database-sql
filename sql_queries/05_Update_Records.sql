USE StudentManagementDB;
GO

-- ============================================================
-- STEP 5: UPDATE Examples
 -- ============================================================
-- 5.1 Update a single student's phone number
UPDATE Students
SET Phone = '07800 200001',
Address = '12 University Road, London, EC1A 1BB'
WHERE StudentNumber = 'STU-2024-001';

-- 5.2 Promote a student from BSc to MSc (transfer programme)
UPDATE Students
SET ProgrammeLevel = 'MSc',
DepartmentID = 1
WHERE StudentID = 4;

-- 5.3 Correct a grade (use transaction for audit safety)
BEGIN TRANSACTION;
UPDATE Grades
SET MarksObtained = 80.00,
Comments = 'Remark after moderation — score revised upward.',
GradedAt = SYSDATETIME()
WHERE EnrolmentID = 3 AND AssessmentID = 1;

-- Verify before committing
SELECT EnrolmentID, AssessmentID, MarksObtained, GradedAt
FROM Grades
WHERE EnrolmentID = 3 AND AssessmentID = 1;
COMMIT TRANSACTION;

-- 5.4 Bulk update: mark all 2023 enrolments as Completed
UPDATE Enrolments
SET Status = 'Completed'
WHERE AcademicYear = '2023/2024'
AND Status = 'Active';

-- 5.5 Deactivate a course (soft delete)
UPDATE Courses
SET IsActive = 0
WHERE CourseCode = 'CSD401';

-- 5.6 Update lecturer's department (with check)
UPDATE Lecturers
SET DepartmentID = 5,
Specialisation = 'Health Data Analytics'
WHERE StaffNumber = 'LEC-006'
AND EXISTS (SELECT 1 FROM Departments WHERE DepartmentID = 5);
