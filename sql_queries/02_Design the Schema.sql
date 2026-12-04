-- Switch to the new database
USE StudentManagementDB;
GO

-- Departments must be created first (referenced by Lecturers and Courses)
CREATE TABLE Departments (
DepartmentID INT IDENTITY(1,1) NOT NULL,
DeptCode CHAR(4) NOT NULL,
DeptName NVARCHAR(100) NOT NULL,
Faculty NVARCHAR(100) NOT NULL,
HeadOfDept NVARCHAR(100) NULL,
Phone VARCHAR(20) NULL,
Email NVARCHAR(150) NULL,
CreatedAt DATETIME2 DEFAULT SYSDATETIME() NOT NULL,
CONSTRAINT PK_Departments PRIMARY KEY CLUSTERED (DepartmentID),
CONSTRAINT UQ_Dept_Code UNIQUE (DeptCode)
);

CREATE TABLE Students (
StudentID INT IDENTITY(1,1) NOT NULL,
StudentNumber VARCHAR(12) NOT NULL, -- e.g. STU-2024-001
FirstName NVARCHAR(80) NOT NULL,
LastName NVARCHAR(80) NOT NULL,
DateOfBirth DATE NOT NULL,
Gender CHAR(1) NOT NULL, -- M / F / O
Email NVARCHAR(150) NOT NULL,
Phone VARCHAR(20) NULL,
Address NVARCHAR(300) NULL,
DepartmentID INT NOT NULL, -- FK added in Step 3
EnrolmentYear INT NOT NULL,
ProgrammeLevel NVARCHAR(20) NOT NULL, -- BSc / MSc / PhD
Status NVARCHAR(20) DEFAULT 'Active' NOT NULL, -- Active/Suspended/Graduated
CreatedAt DATETIME2 DEFAULT SYSDATETIME() NOT NULL,
CONSTRAINT PK_Students PRIMARY KEY CLUSTERED (StudentID),
CONSTRAINT UQ_StudentNumber UNIQUE (StudentNumber),
CONSTRAINT UQ_Student_Email UNIQUE (Email),
CONSTRAINT CK_Gender CHECK (Gender IN ('M','F','O')),
CONSTRAINT CK_StudentStatus CHECK (Status IN
('Active','Suspended','Graduated','Withdrawn')),
CONSTRAINT CK_EnrolmentYear CHECK (EnrolmentYear BETWEEN 2000 AND 2100)
);

CREATE TABLE Lecturers (
LecturerID INT IDENTITY(1,1) NOT NULL,
StaffNumber VARCHAR(12) NOT NULL, -- e.g. LEC-001
FirstName NVARCHAR(80) NOT NULL,
LastName NVARCHAR(80) NOT NULL,
Title NVARCHAR(20) NULL, -- Dr / Prof / Mr / Ms
Email NVARCHAR(150) NOT NULL,
Phone VARCHAR(20) NULL,
DepartmentID INT NOT NULL,
Specialisation NVARCHAR(200) NULL,
HireDate DATE NOT NULL,
IsActive BIT DEFAULT 1 NOT NULL,
CreatedAt DATETIME2 DEFAULT SYSDATETIME() NOT NULL,
CONSTRAINT PK_Lecturers PRIMARY KEY CLUSTERED (LecturerID),
CONSTRAINT UQ_StaffNumber UNIQUE (StaffNumber),
CONSTRAINT UQ_Lecturer_Email UNIQUE (Email)
);

CREATE TABLE Courses (
CourseID INT IDENTITY(1,1) NOT NULL,
CourseCode VARCHAR(10) NOT NULL, -- e.g. CSD601
CourseName NVARCHAR(200) NOT NULL,
DepartmentID INT NOT NULL,
LecturerID INT NOT NULL,
Credits TINYINT NOT NULL, -- 15, 30, 60
Level TINYINT NOT NULL, -- 4=BSc Y1, 7=MSc
Semester TINYINT NOT NULL, -- 1 or 2
MaxStudents INT DEFAULT 30 NOT NULL,
Description NVARCHAR(500) NULL,
IsActive BIT DEFAULT 1 NOT NULL,
CONSTRAINT PK_Courses PRIMARY KEY CLUSTERED (CourseID),
CONSTRAINT UQ_CourseCode UNIQUE (CourseCode),
CONSTRAINT CK_Credits CHECK (Credits IN (15,30,60)),
CONSTRAINT CK_Level CHECK (Level BETWEEN 4 AND 8),
CONSTRAINT CK_Semester CHECK (Semester IN (1,2))
);

CREATE TABLE Enrolments (
EnrolmentID INT IDENTITY(1,1) NOT NULL,
StudentID INT NOT NULL,
CourseID INT NOT NULL,
AcademicYear CHAR(9) NOT NULL, -- e.g. 2024/2025
Semester TINYINT NOT NULL,
EnrolmentDate DATE DEFAULT CAST(SYSDATETIME() AS DATE) NOT NULL,
Status NVARCHAR(20) DEFAULT 'Active' NOT NULL,
CONSTRAINT PK_Enrolments PRIMARY KEY CLUSTERED (EnrolmentID),
CONSTRAINT UQ_Enrolment UNIQUE (StudentID, CourseID, AcademicYear),
CONSTRAINT CK_EnrolStatus CHECK (Status IN ('Active','Withdrawn','Completed','Failed'))
);


CREATE TABLE Assessments (
AssessmentID INT IDENTITY(1,1) NOT NULL,
CourseID INT NOT NULL,
AssessmentName NVARCHAR(150) NOT NULL, -- e.g. Midterm Exam
AssessmentType NVARCHAR(50) NOT NULL, -- Exam/Coursework/Project
MaxMarks DECIMAL(5,2) NOT NULL,
Weighting DECIMAL(5,2) NOT NULL, -- percentage e.g. 40.00
DueDate DATE NULL,
CONSTRAINT PK_Assessments PRIMARY KEY CLUSTERED (AssessmentID),
CONSTRAINT CK_MaxMarks CHECK (MaxMarks > 0),
CONSTRAINT CK_Weighting CHECK (Weighting BETWEEN 0 AND 100)
);

CREATE TABLE Grades (
GradeID INT IDENTITY(1,1) NOT NULL,
EnrolmentID INT NOT NULL,
AssessmentID INT NOT NULL,
MarksObtained DECIMAL(5,2) NOT NULL,
GradedBy INT NULL, -- LecturerID
GradedAt DATETIME2 DEFAULT SYSDATETIME() NOT NULL,
Comments NVARCHAR(500) NULL,
CONSTRAINT PK_Grades PRIMARY KEY CLUSTERED (GradeID),
CONSTRAINT UQ_Grade UNIQUE (EnrolmentID, AssessmentID),
CONSTRAINT CK_MarksObtained CHECK (MarksObtained >= 0)
);

-- Academic year calendar: tracks semester dates and status
CREATE TABLE AcademicYears (
AcademicYearID INT IDENTITY(1,1) NOT NULL,
YearCode CHAR(9) NOT NULL, -- e.g. 2024/2025
StartDate DATE NOT NULL,
EndDate DATE NOT NULL,
Sem1Start DATE NOT NULL,
Sem1End DATE NOT NULL,
Sem2Start DATE NOT NULL,
Sem2End DATE NOT NULL,
IsCurrent BIT DEFAULT 0 NOT NULL,
CONSTRAINT PK_AcademicYears PRIMARY KEY CLUSTERED (AcademicYearID),
CONSTRAINT UQ_YearCode UNIQUE (YearCode),
CONSTRAINT CK_YearDates CHECK (EndDate > StartDate)
);

-- Campus rooms, lecture theatres and labs
CREATE TABLE Rooms (
RoomID INT IDENTITY(1,1) NOT NULL,
RoomCode VARCHAR(10) NOT NULL, -- e.g. LT-01, LAB-3A
RoomName NVARCHAR(100) NOT NULL,
Building NVARCHAR(100) NOT NULL,
Floor TINYINT NOT NULL DEFAULT 0,
Capacity SMALLINT NOT NULL,
RoomType NVARCHAR(30) NOT NULL, -- Lecture/Lab/Seminar/Office
HasProjector BIT DEFAULT 1 NOT NULL,
HasComputers BIT DEFAULT 0 NOT NULL,
IsAvailable BIT DEFAULT 1 NOT NULL,
CONSTRAINT PK_Rooms PRIMARY KEY CLUSTERED (RoomID),
CONSTRAINT UQ_RoomCode UNIQUE (RoomCode),
CONSTRAINT CK_Capacity CHECK (Capacity > 0),
CONSTRAINT CK_RoomType CHECK (RoomType IN ('Lecture','Lab','Seminar','Office','Studio'))
);

-- Scheduled class sessions: links course, room, lecturer and time slot
CREATE TABLE Timetable (
TimetableID INT IDENTITY(1,1) NOT NULL,
CourseID INT NOT NULL,
RoomID INT NOT NULL,
LecturerID INT NOT NULL,
AcademicYearID INT NOT NULL,
DayOfWeek TINYINT NOT NULL, -- 1=Mon .. 5=Fri
StartTime TIME(0) NOT NULL,
EndTime TIME(0) NOT NULL,
SessionType NVARCHAR(20) DEFAULT 'Lecture' NOT NULL, -- Lecture/Lab/Tutorial
WeekPattern NVARCHAR(10) DEFAULT 'Weekly' NOT NULL, -- Weekly/Odd/Even
CONSTRAINT PK_Timetable PRIMARY KEY CLUSTERED (TimetableID),
CONSTRAINT UQ_Room_Slot UNIQUE (RoomID, AcademicYearID, DayOfWeek, StartTime),
CONSTRAINT CK_DayOfWeek CHECK (DayOfWeek BETWEEN 1 AND 7),
CONSTRAINT CK_TimeOrder CHECK (EndTime > StartTime),
CONSTRAINT CK_SessionType CHECK (SessionType IN ('Lecture','Lab','Tutorial','Workshop'))
);

-- Student attendance record per timetable session
CREATE TABLE Attendance (
AttendanceID INT IDENTITY(1,1) NOT NULL,
StudentID INT NOT NULL,
TimetableID INT NOT NULL,
SessionDate DATE NOT NULL,
Status NVARCHAR(20) DEFAULT 'Present' NOT NULL, -- Present/Absent/Late/Excused
RecordedBy INT NULL, -- LecturerID
Notes NVARCHAR(300) NULL,
RecordedAt DATETIME2 DEFAULT SYSDATETIME() NOT NULL,
CONSTRAINT PK_Attendance PRIMARY KEY CLUSTERED (AttendanceID),
CONSTRAINT UQ_Attendance UNIQUE (StudentID, TimetableID, SessionDate),
CONSTRAINT CK_AttendStatus CHECK (Status IN ('Present','Absent','Late','Excused'))
);

-- Library catalogue: books and digital resources
CREATE TABLE LibraryBooks (
BookID INT IDENTITY(1,1) NOT NULL,
ISBN VARCHAR(20) NOT NULL,
Title NVARCHAR(300) NOT NULL,
Author NVARCHAR(200) NOT NULL,
Publisher NVARCHAR(150) NULL,
PublishedYear SMALLINT NULL,
Edition NVARCHAR(20) NULL,
Category NVARCHAR(80) NOT NULL, -- Computing/Science/Business
TotalCopies SMALLINT DEFAULT 1 NOT NULL,
AvailableCopies SMALLINT DEFAULT 1 NOT NULL,
Location NVARCHAR(50) NULL, -- Shelf reference e.g. A3-CS-001
IsDigital BIT DEFAULT 0 NOT NULL,
CONSTRAINT PK_LibraryBooks PRIMARY KEY CLUSTERED (BookID),
CONSTRAINT UQ_ISBN UNIQUE (ISBN),
CONSTRAINT CK_Copies CHECK (AvailableCopies >= 0 AND TotalCopies >= AvailableCopies)
);

-- Book borrowing and return records
CREATE TABLE LibraryLoans (
LoanID INT IDENTITY(1,1) NOT NULL,
BookID INT NOT NULL,
StudentID INT NOT NULL,
LoanDate DATE DEFAULT CAST(SYSDATETIME() AS DATE) NOT NULL,
DueDate DATE NOT NULL,
ReturnDate DATE NULL, -- NULL = not yet returned
RenewCount TINYINT DEFAULT 0 NOT NULL,
Status NVARCHAR(20) DEFAULT 'Active' NOT NULL, -- Active/Returned/Overdue/Lost
FineDue DECIMAL(6,2) DEFAULT 0.00 NOT NULL, -- £ overdue fine
CONSTRAINT PK_LibraryLoans PRIMARY KEY CLUSTERED (LoanID),
CONSTRAINT CK_LoanDates CHECK (DueDate >= LoanDate),
CONSTRAINT CK_ReturnDate CHECK (ReturnDate IS NULL OR ReturnDate >= LoanDate),
CONSTRAINT CK_LoanStatus CHECK (Status IN ('Active','Returned','Overdue','Lost')),
CONSTRAINT CK_RenewCount CHECK (RenewCount <= 3),
CONSTRAINT CK_FineDue CHECK (FineDue >= 0)
);

-- Fee schedules: amount owed per programme level and academic year
CREATE TABLE StudentFees (
FeeID INT IDENTITY(1,1) NOT NULL,
AcademicYearID INT NOT NULL,
ProgrammeLevel NVARCHAR(20) NOT NULL, -- BSc / MSc / PhD
FeeType NVARCHAR(50) NOT NULL, -- Tuition/Accommodation/Registration
Amount DECIMAL(10,2) NOT NULL,
Currency CHAR(3) DEFAULT 'GBP' NOT NULL,
DueDate DATE NOT NULL,
Description NVARCHAR(300) NULL,
CONSTRAINT PK_StudentFees PRIMARY KEY CLUSTERED (FeeID),
CONSTRAINT UQ_FeeSchedule UNIQUE (AcademicYearID, ProgrammeLevel, FeeType),
CONSTRAINT CK_FeeAmount CHECK (Amount > 0),
CONSTRAINT CK_ProgLevel CHECK (ProgrammeLevel IN ('BSc','MSc','PhD','Foundation'))
);

-- Individual fee payment transactions per student
CREATE TABLE FeePayments (
PaymentID INT IDENTITY(1,1) NOT NULL,
StudentID INT NOT NULL,
FeeID INT NOT NULL,
AmountPaid DECIMAL(10,2) NOT NULL,
PaymentDate DATE DEFAULT CAST(SYSDATETIME() AS DATE) NOT NULL,
PaymentMethod NVARCHAR(30) NOT NULL, -- BankTransfer/Card/Bursary/Waiver
TransactionRef VARCHAR(50) NULL, -- Bank/card reference number
RecordedBy NVARCHAR(100) NULL, -- Finance staff name
Notes NVARCHAR(300) NULL,
CONSTRAINT PK_FeePayments PRIMARY KEY CLUSTERED (PaymentID),
CONSTRAINT CK_AmountPaid CHECK (AmountPaid > 0),

CONSTRAINT CK_PayMethod CHECK (PaymentMethod IN
('BankTransfer','Card','Bursary','Scholarship','Waiver','Cash'))
 );

-- ■■ Summary: all 15 tables created successfully ■■
SELECT name AS TableName, create_date AS CreatedAt
FROM sys.tables
WHERE is_ms_shipped = 0
ORDER BY create_date;

