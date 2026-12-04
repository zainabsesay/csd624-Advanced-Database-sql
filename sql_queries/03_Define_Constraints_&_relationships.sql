USE StudentManagementDB;
GO

-- ============================================================
-- STEP 3: Foreign Key Constraints
-- ============================================================

-- Students.DepartmentID -> Departments
ALTER TABLE Students
ADD CONSTRAINT FK_Students_Dept
FOREIGN KEY (DepartmentID)
REFERENCES Departments (DepartmentID)
ON UPDATE CASCADE
ON DELETE NO ACTION;

-- Lecturers.DepartmentID -> Departments
ALTER TABLE Lecturers
ADD CONSTRAINT FK_Lecturers_Dept
FOREIGN KEY (DepartmentID)
REFERENCES Departments (DepartmentID)
ON UPDATE CASCADE
ON DELETE NO ACTION;

-- Courses.DepartmentID -> Departments
ALTER TABLE Courses
ADD CONSTRAINT FK_Courses_Dept
FOREIGN KEY (DepartmentID)
REFERENCES Departments (DepartmentID)
ON UPDATE CASCADE
ON DELETE NO ACTION;

-- Courses.LecturerID -> Lecturers
ALTER TABLE Courses
ADD CONSTRAINT FK_Courses_Lecturer
FOREIGN KEY (LecturerID)
REFERENCES Lecturers (LecturerID)
ON UPDATE NO ACTION
ON DELETE NO ACTION;

 -- Enrolments.StudentID -> Students
ALTER TABLE Enrolments
ADD CONSTRAINT FK_Enrolments_Student
FOREIGN KEY (StudentID)
REFERENCES Students (StudentID)
ON UPDATE CASCADE
ON DELETE NO ACTION;

-- int Enrolments.CourseID -> Courses
ALTER TABLE Enrolments
ADD CONSTRAINT FK_Enrolments_Course
FOREIGN KEY (CourseID)
REFERENCES Courses (CourseID)
ON UPDATE NO ACTION
ON DELETE NO ACTION;

-- Assessments.CourseID -> Courses
ALTER TABLE Assessments
ADD CONSTRAINT FK_Assessments_Course
FOREIGN KEY (CourseID)
REFERENCES Courses (CourseID)
ON UPDATE CASCADE
ON DELETE CASCADE; -- deleting a course removes its assessments

-- Grades.EnrolmentID -> Enrolments
ALTER TABLE Grades
ADD CONSTRAINT FK_Grades_Enrolment
FOREIGN KEY (EnrolmentID)
REFERENCES Enrolments (EnrolmentID)
ON UPDATE CASCADE
ON DELETE NO ACTION;

-- Grades.AssessmentID -> Assessments
ALTER TABLE Grades
ADD CONSTRAINT FK_Grades_Assessment
FOREIGN KEY (AssessmentID)
REFERENCES Assessments (AssessmentID)
ON UPDATE NO ACTION
ON DELETE NO ACTION;

-- Grades.GradedBy -> Lecturers
ALTER TABLE Grades
ADD CONSTRAINT FK_Grades_Lecturer
FOREIGN KEY (GradedBy)
REFERENCES Lecturers (LecturerID)
ON UPDATE NO ACTION
ON DELETE SET NULL; -- if lecturer deleted, preserve grade, clear GradedBy

-- AcademicYears: standalone (no FKs required — referenced by others)

-- Timetable FKs
ALTER TABLE Timetable
ADD CONSTRAINT FK_Timetable_Course
FOREIGN KEY (CourseID) REFERENCES Courses (CourseID) ON UPDATE CASCADE ON DELETE NO
ACTION;
ALTER TABLE Timetable
ADD CONSTRAINT FK_Timetable_Room
FOREIGN KEY (RoomID) REFERENCES Rooms (RoomID) ON UPDATE CASCADE ON DELETE NO ACTION;
ALTER TABLE Timetable
ADD CONSTRAINT FK_Timetable_Lecturer
FOREIGN KEY (LecturerID) REFERENCES Lecturers (LecturerID) ON UPDATE NO ACTION ON DELETE
NO ACTION;
ALTER TABLE Timetable
ADD CONSTRAINT FK_Timetable_AcYear
FOREIGN KEY (AcademicYearID) REFERENCES AcademicYears (AcademicYearID) ON UPDATE CASCADE
ON DELETE NO ACTION;

-- Attendance FKs

-- Attendance -> Students
IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'FK_Attendance_Student'
      AND parent_object_id = OBJECT_ID('dbo.Attendance')
)
BEGIN
    ALTER TABLE dbo.Attendance
    ADD CONSTRAINT FK_Attendance_Student
    FOREIGN KEY (StudentID)
    REFERENCES dbo.Students (StudentID)
    ON UPDATE CASCADE
    ON DELETE NO ACTION;
END;


-- Attendance -> Timetable
IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'FK_Attendance_Timetable'
      AND parent_object_id = OBJECT_ID('dbo.Attendance')
)
BEGIN
    ALTER TABLE dbo.Attendance
    ADD CONSTRAINT FK_Attendance_Timetable
    FOREIGN KEY (TimetableID)
    REFERENCES dbo.Timetable (TimetableID)
    ON UPDATE NO ACTION
    ON DELETE NO ACTION;
END;


-- Attendance -> Lecturers
IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'FK_Attendance_Lecturer'
      AND parent_object_id = OBJECT_ID('dbo.Attendance')
)
BEGIN
    ALTER TABLE dbo.Attendance
    ADD CONSTRAINT FK_Attendance_Lecturer
    FOREIGN KEY (RecordedBy)
    REFERENCES dbo.Lecturers (LecturerID)
    ON UPDATE NO ACTION
    ON DELETE SET NULL;
END;

-- LibraryLoans FKs
ALTER TABLE LibraryLoans
ADD CONSTRAINT FK_Loans_Book
FOREIGN KEY (BookID) REFERENCES LibraryBooks (BookID) ON UPDATE CASCADE ON DELETE NO
ACTION;
ALTER TABLE LibraryLoans
ADD CONSTRAINT FK_Loans_Student
FOREIGN KEY (StudentID) REFERENCES Students (StudentID) ON UPDATE CASCADE ON DELETE NO
ACTION;

-- StudentFees FKs
ALTER TABLE StudentFees
ADD CONSTRAINT FK_Fees_AcYear
FOREIGN KEY (AcademicYearID) REFERENCES AcademicYears (AcademicYearID) ON UPDATE CASCADE
ON DELETE NO ACTION;

-- FeePayments FKs
ALTER TABLE FeePayments
ADD CONSTRAINT FK_Payments_Student
FOREIGN KEY (StudentID) REFERENCES Students (StudentID) ON UPDATE CASCADE ON DELETE NO
ACTION;
ALTER TABLE FeePayments
ADD CONSTRAINT FK_Payments_Fee
FOREIGN KEY (FeeID) REFERENCES StudentFees (FeeID) ON UPDATE CASCADE ON DELETE NO ACTION;

-- Verify all foreign keys were created
SELECT
fk.name AS constraint_name,
tp.name AS parent_table,
cp.name AS parent_column,
tr.name AS referenced_table,
cr.name AS referenced_column
FROM sys.foreign_keys fk
JOIN sys.tables tp ON tp.object_id = fk.parent_object_id
JOIN sys.tables tr ON tr.object_id = fk.referenced_object_id
JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
JOIN sys.columns cp ON cp.object_id = fkc.parent_object_id AND cp.column_id =
fkc.parent_column_id
JOIN sys.columns cr ON cr.object_id = fkc.referenced_object_id AND cr.column_id =
fkc.referenced_column_id
ORDER BY tp.name, fk.name;

