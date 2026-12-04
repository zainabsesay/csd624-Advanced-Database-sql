USE StudentManagementDB;
GO

CREATE PROCEDURE usp_EnrolStudent
@StudentNumber NVARCHAR(12),
@CourseCode VARCHAR(10),
@AcademicYear CHAR(9),
@Semester TINYINT
AS
BEGIN
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @StudentID INT, @CourseID INT, @Capacity INT, @Enrolled INT;

-- Resolve student
SELECT @StudentID = StudentID FROM Students
WHERE StudentNumber = @StudentNumber AND Status = 'Active';
IF @StudentID IS NULL
THROW 50001, 'Student not found or not active.', 1;

-- Resolve course
SELECT @CourseID = CourseID, @Capacity = MaxStudents
FROM Courses WHERE CourseCode = @CourseCode AND IsActive = 1;
IF @CourseID IS NULL
THROW 50002, 'Course not found or not active.', 1;

-- Check capacity
SELECT @Enrolled = COUNT(*) FROM Enrolments
WHERE CourseID = @CourseID AND AcademicYear = @AcademicYear AND Status = 'Active';
IF @Enrolled >= @Capacity
THROW 50003, 'Course is full — enrolment rejected.', 1;

-- Check for duplicate enrolment
IF EXISTS (SELECT 1 FROM Enrolments
WHERE StudentID = @StudentID AND CourseID = @CourseID
AND AcademicYear = @AcademicYear)
THROW 50004, 'Student is already enrolled in this course.', 1;

-- Insert enrolment
BEGIN TRANSACTION;
INSERT INTO Enrolments (StudentID, CourseID, AcademicYear, Semester, Status)
VALUES (@StudentID, @CourseID, @AcademicYear, @Semester, 'Active');
COMMIT TRANSACTION;
SELECT 'SUCCESS' AS Result, SCOPE_IDENTITY() AS EnrolmentID;
END;
GO

-- Execute
EXEC usp_EnrolStudent
@StudentNumber = 'STU-2024-006',
@CourseCode = 'CSD624',
@AcademicYear = '2024/2025',
@Semester = 1;



CREATE PROCEDURE usp_RecordGrade
@StudentNumber VARCHAR(12),
@CourseCode VARCHAR(10),
@AssessmentName NVARCHAR(150),
@MarksObtained DECIMAL(5,2),
@GradedByStaff VARCHAR(12),
@Comments NVARCHAR(500) = NULL
AS
BEGIN
SET NOCOUNT ON; SET XACT_ABORT ON;

DECLARE @EnrolmentID INT, @AssessmentID INT,
@LecturerID INT, @MaxMarks DECIMAL(5,2);

SELECT @EnrolmentID = e.EnrolmentID
FROM Enrolments e
JOIN Students s ON s.StudentID = e.StudentID AND s.StudentNumber = @StudentNumber
JOIN Courses c ON c.CourseID = e.CourseID AND c.CourseCode = @CourseCode
WHERE e.Status = 'Active';

IF @EnrolmentID IS NULL
THROW 50005, 'Active enrolment not found for this student and course.', 1;

SELECT @AssessmentID = AssessmentID, @MaxMarks = MaxMarks
FROM Assessments a
JOIN Courses c ON c.CourseID = a.CourseID AND c.CourseCode = @CourseCode
WHERE a.AssessmentName = @AssessmentName;

IF @AssessmentID IS NULL
THROW 50006, 'Assessment not found.', 1;

IF @MarksObtained > @MaxMarks
THROW 50007, 'Marks obtained cannot exceed the maximum marks.', 1;

SELECT @LecturerID = LecturerID FROM Lecturers WHERE StaffNumber = @GradedByStaff;

MERGE Grades AS target
USING (SELECT @EnrolmentID, @AssessmentID) AS src (EnrolmentID, AssessmentID)
ON target.EnrolmentID = src.EnrolmentID AND target.AssessmentID = src.AssessmentID
WHEN MATCHED THEN
UPDATE SET MarksObtained = @MarksObtained, GradedBy = @LecturerID,
GradedAt = SYSDATETIME(), Comments = @Comments
WHEN NOT MATCHED THEN
INSERT (EnrolmentID, AssessmentID, MarksObtained, GradedBy, Comments)
VALUES (@EnrolmentID, @AssessmentID, @MarksObtained, @LecturerID, @Comments);

SELECT 'SUCCESS' AS Result, @MarksObtained AS MarksRecorded;
END;
GO

