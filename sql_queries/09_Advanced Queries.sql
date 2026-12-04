USE StudentManagementDB;
GO

-- Compute each student's weighted average for CSD624
-- Weighted Average = SUM(MarksObtained * Weighting) / SUM(Weighting)
SELECT
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
c.CourseCode,
c.CourseName,
ROUND(SUM(g.MarksObtained * a.Weighting / 100.0)
/ NULLIF(SUM(a.Weighting / 100.0), 0), 2) AS WeightedAverage,
CASE
WHEN SUM(g.MarksObtained * a.Weighting / 100.0) / NULLIF(SUM(a.Weighting/100.0),0) >= 70
THEN 'Distinction'
WHEN SUM(g.MarksObtained * a.Weighting / 100.0) / NULLIF(SUM(a.Weighting/100.0),0) >= 60
THEN 'Merit'
WHEN SUM(g.MarksObtained * a.Weighting / 100.0) / NULLIF(SUM(a.Weighting/100.0),0) >= 50
THEN 'Pass'
ELSE 'Fail'
END AS Classification
FROM Students s
JOIN Enrolments e ON e.StudentID = s.StudentID
JOIN Courses c ON c.CourseID = e.CourseID
JOIN Grades g ON g.EnrolmentID = e.EnrolmentID
JOIN Assessments a ON a.AssessmentID = g.AssessmentID
WHERE c.CourseCode = 'CSD624'
GROUP BY s.StudentNumber, s.FirstName, s.LastName, c.CourseCode, c.CourseName
ORDER BY WeightedAverage DESC;

-- Rank students by grade within each course using window functions
WITH CourseMarks AS (
SELECT
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
c.CourseCode,
ROUND(AVG(g.MarksObtained), 2) AS AvgMark
FROM Students s
JOIN Enrolments e ON e.StudentID = s.StudentID
JOIN Courses c ON c.CourseID = e.CourseID
JOIN Grades g ON g.EnrolmentID = e.EnrolmentID
GROUP BY s.StudentNumber, s.FirstName, s.LastName, c.CourseCode
)
SELECT
CourseCode,
StudentName,
AvgMark,
RANK() OVER (PARTITION BY CourseCode ORDER BY AvgMark DESC) AS CourseRank,
DENSE_RANK() OVER (PARTITION BY CourseCode ORDER BY AvgMark DESC) AS DenseRank,
NTILE(4) OVER (PARTITION BY CourseCode ORDER BY AvgMark DESC) AS Quartile,
ROUND(AVG(AvgMark) OVER (PARTITION BY CourseCode), 2) AS CourseAverage,
AvgMark - AVG(AvgMark) OVER (PARTITION BY CourseCode) AS DiffFromAvg
FROM CourseMarks
ORDER BY CourseCode, CourseRank;

-- Full academic transcript for a specific student
WITH StudentGrades AS (
SELECT
c.CourseCode,
c.CourseName,
c.Credits,
a.AssessmentName,
a.AssessmentType,
a.Weighting,
g.MarksObtained,
ROUND(g.MarksObtained * a.Weighting / 100.0, 2) AS WeightedMark
FROM Enrolments e
JOIN Courses c ON c.CourseID = e.CourseID
JOIN Grades g ON g.EnrolmentID = e.EnrolmentID
JOIN Assessments a ON a.AssessmentID = g.AssessmentID
WHERE e.StudentID = 1 -- James Koroma
),
CourseSummary AS (
SELECT
CourseCode, CourseName, Credits,
ROUND(SUM(WeightedMark), 2) AS FinalMark,
CASE
WHEN SUM(WeightedMark) >= 70 THEN 'Distinction'
WHEN SUM(WeightedMark) >= 60 THEN 'Merit'
WHEN SUM(WeightedMark) >= 50 THEN 'Pass'
ELSE 'Fail'
END AS Grade
FROM StudentGrades
GROUP BY CourseCode, CourseName, Credits
)
SELECT
CourseCode, CourseName, Credits, FinalMark, Grade,
SUM(Credits) OVER () AS TotalCredits,
ROUND(SUM(FinalMark * Credits) OVER () / NULLIF(SUM(Credits) OVER (), 0), 2) AS GPA
FROM CourseSummary
ORDER BY CourseCode;

-- Pivot: students as rows, assessments as columns (dynamic)
SELECT
s.FirstName + ' ' + s.LastName AS Student,
MAX(CASE WHEN a.AssessmentName = 'Database Design Assignment'
THEN g.MarksObtained END) AS [DB Design Assign],
MAX(CASE WHEN a.AssessmentName = 'Final Written Examination'
THEN g.MarksObtained END) AS [Final Exam],
ROUND(AVG(g.MarksObtained), 2) AS [Average]
FROM Students s
JOIN Enrolments e ON e.StudentID = s.StudentID
JOIN Courses c ON c.CourseID = e.CourseID AND c.CourseCode = 'CSD624'
JOIN Grades g ON g.EnrolmentID = e.EnrolmentID
JOIN Assessments a ON a.AssessmentID = g.AssessmentID
GROUP BY s.StudentID, s.FirstName, s.LastName
ORDER BY [Average] DESC;

-- Students with weighted average below 50 in any active course
WITH AtRisk AS (
SELECT
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
s.Email,
c.CourseCode,
c.CourseName,
l.Title + ' ' + l.LastName AS Lecturer,
ROUND(SUM(g.MarksObtained * a.Weighting / 100.0)
/ NULLIF(SUM(a.Weighting / 100.0), 0), 2) AS CurrentAvg
FROM Students s
JOIN Enrolments e ON e.StudentID = s.StudentID AND e.Status = 'Active'
JOIN Courses c ON c.CourseID = e.CourseID AND c.IsActive = 1
JOIN Grades g ON g.EnrolmentID = e.EnrolmentID
JOIN Assessments a ON a.AssessmentID = g.AssessmentID
JOIN Lecturers l ON l.LecturerID = c.LecturerID
GROUP BY s.StudentNumber, s.FirstName, s.LastName, s.Email,
c.CourseCode, c.CourseName, l.Title, l.LastName
)
SELECT *, 'REQUIRES ACADEMIC SUPPORT' AS Flag
FROM AtRisk
WHERE CurrentAvg < 50
ORDER BY CurrentAvg ASC;

-- Attendance percentage per student per course
SELECT
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
c.CourseCode,
COUNT(a.AttendanceID) AS TotalSessions,
SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Present,
SUM(CASE WHEN a.Status = 'Absent' THEN 1 ELSE 0 END) AS Absent,
SUM(CASE WHEN a.Status = 'Late' THEN 1 ELSE 0 END) AS Late,
ROUND(100.0 * SUM(CASE WHEN a.Status IN ('Present','Late')
THEN 1 ELSE 0 END) / NULLIF(COUNT(a.AttendanceID),0), 1) AS AttendancePct,
CASE WHEN ROUND(100.0 * SUM(CASE WHEN a.Status IN ('Present','Late')
THEN 1 ELSE 0 END) / NULLIF(COUNT(a.AttendanceID),0), 1) < 75
THEN 'AT RISK' ELSE 'OK' END AS AttendanceFlag
FROM Students s
JOIN Attendance a ON a.StudentID = s.StudentID
JOIN Timetable t ON t.TimetableID = a.TimetableID
JOIN Courses c ON c.CourseID = t.CourseID
GROUP BY s.StudentNumber, s.FirstName, s.LastName, c.CourseCode
ORDER BY AttendancePct ASC;

-- Identify overdue loans and calculate fines (GBP 0.20 per day)
SELECT
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
s.Email,
b.Title,
b.ISBN,
l.LoanDate,
l.DueDate,
DATEDIFF(DAY, l.DueDate, CAST(SYSDATETIME() AS DATE)) AS DaysOverdue,
ROUND(DATEDIFF(DAY, l.DueDate, CAST(SYSDATETIME() AS DATE)) * 0.20, 2) AS FineGBP
FROM LibraryLoans l
JOIN Students s ON s.StudentID = l.StudentID
JOIN LibraryBooks b ON b.BookID = l.BookID
WHERE l.Status = 'Overdue'
AND l.ReturnDate IS NULL
AND l.DueDate < CAST(SYSDATETIME() AS DATE)
ORDER BY DaysOverdue DESC;

-- Fee balance: amount owed vs amount paid per student per fee
WITH FeeOwed AS (
SELECT
s.StudentID,
s.StudentNumber,
s.FirstName + ' ' + s.LastName AS StudentName,
sf.FeeType,
sf.Amount AS FeeDue,
ay.YearCode AS AcademicYear
FROM Students s
JOIN AcademicYears ay ON ay.IsCurrent = 1
JOIN StudentFees sf ON sf.AcademicYearID = ay.AcademicYearID
AND sf.ProgrammeLevel = s.ProgrammeLevel
WHERE s.Status = 'Active'
),
FeesPaid AS (
SELECT fp.StudentID, fp.FeeID,
SUM(fp.AmountPaid) AS TotalPaid
FROM FeePayments fp
GROUP BY fp.StudentID, fp.FeeID
)
SELECT
fo.StudentNumber,
fo.StudentName,
fo.AcademicYear,
fo.FeeType,
fo.FeeDue,
ISNULL(fp.TotalPaid, 0) AS AmountPaid,
fo.FeeDue - ISNULL(fp.TotalPaid, 0) AS BalanceOwing,
CASE WHEN fo.FeeDue - ISNULL(fp.TotalPaid,0) <= 0
THEN 'CLEARED' ELSE 'OUTSTANDING' END AS PaymentStatus
FROM FeeOwed fo
LEFT JOIN StudentFees sf ON sf.ProgrammeLevel = fo.FeeType
LEFT JOIN FeesPaid fp ON fp.StudentID = fo.StudentID AND fp.FeeID = sf.FeeID
ORDER BY BalanceOwing DESC;