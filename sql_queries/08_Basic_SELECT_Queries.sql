USE StudentManagementDB;
GO

-- ============================================================
-- STEP 8: Basic SELECT Queries
-- ============================================================

-- 8.1 List all active MSc students
SELECT StudentNumber, FirstName + ' ' + LastName AS FullName,
Email, EnrolmentYear
FROM Students
WHERE Status = 'Active' AND ProgrammeLevel = 'MSc'
ORDER BY LastName, FirstName;

-- 8.2 Find all courses taught by Dr Fofanah
SELECT c.CourseCode, c.CourseName, c.Credits, c.Level, c.Semester
FROM Courses c
JOIN Lecturers l ON l.LecturerID = c.LecturerID
WHERE l.LastName = 'Fofanah' AND c.IsActive = 1
ORDER BY c.Level, c.CourseCode;


-- 8.3 Count students per department
SELECT d.DeptName, d.DeptCode,
COUNT(s.StudentID) AS StudentCount
FROM Departments d
LEFT JOIN Students s ON s.DepartmentID = d.DepartmentID
AND s.Status = 'Active'
GROUP BY d.DeptName, d.DeptCode
ORDER BY StudentCount DESC;

-- 8.4 Students enrolled in CSD624 with their grades
SELECT s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
a.AssessmentName,
g.MarksObtained,
a.MaxMarks
FROM Students s
JOIN Enrolments e ON e.StudentID = s.StudentID
JOIN Courses c ON c.CourseID = e.CourseID AND c.CourseCode = 'CSD624'
JOIN Grades g ON g.EnrolmentID = e.EnrolmentID
JOIN Assessments a ON a.AssessmentID = g.AssessmentID
ORDER BY s.LastName, a.AssessmentName;

-- 8.5 Courses with available places (not fully enrolled)
SELECT c.CourseCode, c.CourseName,
c.MaxStudents,
COUNT(e.EnrolmentID) AS EnrolledCount,
c.MaxStudents - COUNT(e.EnrolmentID) AS PlacesRemaining
FROM Courses c
LEFT JOIN Enrolments e ON e.CourseID = c.CourseID AND e.Status = 'Active'
WHERE c.IsActive = 1
GROUP BY c.CourseCode, c.CourseName, c.MaxStudents
HAVING COUNT(e.EnrolmentID) < c.MaxStudents
ORDER BY PlacesRemaining DESC;

-- 8.6 Students with no grades recorded yet
SELECT s.StudentNumber, s.FirstName + ' ' + s.LastName AS StudentName,
c.CourseCode, e.AcademicYear
FROM Students s
JOIN Enrolments e ON e.StudentID = s.StudentID AND e.Status = 'Active'
JOIN Courses c ON c.CourseID = e.CourseID
WHERE NOT EXISTS (
SELECT 1 FROM Grades g WHERE g.EnrolmentID = e.EnrolmentID
)
ORDER BY c.CourseCode, s.LastName;


