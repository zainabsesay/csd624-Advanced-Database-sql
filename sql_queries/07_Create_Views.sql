USE StudentManagementDB;
GO

-- ============================================================
-- STEP 7: CREATE VIEWs
-- ============================================================

CREATE VIEW vw_StudentEnrolmentSummary
WITH SCHEMABINDING
AS
SELECT
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS FullName,
s.ProgrammeLevel,
s.Status AS StudentStatus,
d.DeptName AS Department,
c.CourseCode,
c.CourseName,
e.AcademicYear,
e.Semester,
e.Status AS EnrolmentStatus,
e.EnrolmentDate
FROM dbo.Students s
JOIN dbo.Departments d ON d.DepartmentID = s.DepartmentID
JOIN dbo.Enrolments e ON e.StudentID = s.StudentID
JOIN dbo.Courses c ON c.CourseID = e.CourseID
WHERE s.Status = 'Active'
AND e.Status IN ('Active', 'Completed');
GO

CREATE VIEW vw_CourseGradeSummary
WITH SCHEMABINDING
AS
SELECT
c.CourseCode,
c.CourseName,
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
a.AssessmentName,
a.AssessmentType,
a.MaxMarks,
a.Weighting,
g.MarksObtained,
ROUND(g.MarksObtained * a.Weighting / 100, 2) AS WeightedScore,
CASE
WHEN g.MarksObtained >= 70 THEN 'Distinction'
WHEN g.MarksObtained >= 60 THEN 'Merit'
WHEN g.MarksObtained >= 50 THEN 'Pass'
ELSE 'Fail'
END AS GradeBand,
l.Title + ' ' + l.LastName AS GradedBy
FROM dbo.Grades g
JOIN dbo.Enrolments e ON e.EnrolmentID = g.EnrolmentID
JOIN dbo.Students s ON s.StudentID = e.StudentID
JOIN dbo.Courses c ON c.CourseID = e.CourseID
JOIN dbo.Assessments a ON a.AssessmentID = g.AssessmentID
LEFT JOIN dbo.Lecturers l ON l.LecturerID = g.GradedBy;
GO

CREATE VIEW vw_DepartmentStats
AS
SELECT
d.DeptCode,
d.DeptName,
COUNT(DISTINCT s.StudentID) AS TotalStudents,
COUNT(DISTINCT c.CourseID) AS TotalCourses,
COUNT(DISTINCT l.LecturerID) AS TotalLecturers,
AVG(CAST(g.MarksObtained AS FLOAT)) AS AvgGrade
FROM dbo.Departments d
LEFT JOIN dbo.Students s ON s.DepartmentID = d.DepartmentID AND s.Status = 'Active'
LEFT JOIN dbo.Courses c ON c.DepartmentID = d.DepartmentID AND c.IsActive = 1
LEFT JOIN dbo.Lecturers l ON l.DepartmentID = d.DepartmentID AND l.IsActive = 1
LEFT JOIN dbo.Enrolments e ON e.StudentID = s.StudentID
LEFT JOIN dbo.Grades g ON g.EnrolmentID = e.EnrolmentID
GROUP BY d.DeptCode, d.DeptName;
GO

-- Query the views
SELECT * FROM vw_StudentEnrolmentSummary ORDER BY AcademicYear, CourseCode;
SELECT * FROM vw_CourseGradeSummary WHERE CourseCode = 'CSD624' ORDER BY StudentName;
SELECT * FROM vw_DepartmentStats ORDER BY TotalStudents DESC;

