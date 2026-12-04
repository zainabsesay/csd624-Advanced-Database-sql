USE StudentManagementDB;
GO
-- ============================================================
-- STEP 4: INSERT Sample Data
-- ============================================================
INSERT INTO Departments (DeptCode, DeptName, Faculty, HeadOfDept, Phone, Email)
VALUES
('CSCI', 'Computer Science', 'Engineering & Technology', 'Dr A.J. Fofanah', '01234
567890', 'cs@uni.ac.uk'),
('MATH', 'Mathematics & Statistics', 'Science', 'Prof. B. Johnson', '01234 567891',
'math@uni.ac.uk'),
('BUSI', 'Business & Management', 'Business', 'Dr C. Williams', '01234 567892',
'biz@uni.ac.uk'),
('ENGI', 'Electrical Engineering', 'Engineering & Technology', 'Prof. D. Brown', '01234
567893', 'eng@uni.ac.uk'),
('HLTH', 'Health Informatics', 'Health Sciences', 'Dr E. Davis', '01234 567894',
'health@uni.ac.uk');

INSERT INTO Lecturers (StaffNumber, FirstName, LastName, Title, Email, Phone,
DepartmentID, Specialisation, HireDate)
VALUES
('LEC-001', 'Amara', 'Fofanah', 'Dr', 'a.fofanah@uni.ac.uk', '07700 900001', 1, 'Advanced
Database Management', '2015-09-01'),
('LEC-002', 'Brian', 'Johnson', 'Prof', 'b.johnson@uni.ac.uk', '07700 900002', 1,
'Artificial Intelligence', '2010-01-15'),
('LEC-003', 'Carol', 'Williams', 'Dr', 'c.williams@uni.ac.uk', '07700 900003', 2, 'Applied
Statistics', '2018-03-01'),
('LEC-004', 'David', 'Brown', 'Prof', 'd.brown@uni.ac.uk', '07700 900004', 4, 'Embedded
Systems', '2008-09-01'),
('LEC-005', 'Emma', 'Davis', 'Dr', 'e.davis@uni.ac.uk', '07700 900005', 5, 'Clinical Data
Systems', '2020-06-01'),
('LEC-006', 'Frank', 'Miller', 'Mr', 'f.miller@uni.ac.uk', '07700 900006', 3, 'Project
Management', '2019-09-01');

Select * from Students

ALTER TABLE Students
ALTER COLUMN Address NVARCHAR(255) NULL;

INSERT INTO Students (StudentNumber, FirstName, LastName, DateOfBirth, Gender,
Email, Phone, DepartmentID, EnrolmentYear, ProgrammeLevel, Status)
VALUES
('STU-2024-001', 'James', 'Koroma', '2000-05-14', 'M', 'j.koroma@student.uni.ac.uk',
'07800 100001', 1, 2024, 'MSc', 'Active'),
('STU-2024-002', 'Fatima', 'Sesay', '1999-11-22', 'F', 'f.sesay@student.uni.ac.uk', '07800
100002', 1, 2024, 'MSc', 'Active'),
('STU-2024-003', 'Mohamed', 'Bangura', '2001-03-08', 'M', 'm.bangura@student.uni.ac.uk',
'07800 100003', 1, 2024, 'MSc', 'Active'),
('STU-2024-004', 'Aminata', 'Conteh', '2000-07-30', 'F', 'a.conteh@student.uni.ac.uk',
'07800 100004', 2, 2024, 'BSc', 'Active'),
('STU-2024-005', 'Ibrahim', 'Kamara', '1998-12-01', 'M', 'i.kamara@student.uni.ac.uk',
'07800 100005', 1, 2023, 'MSc', 'Active'),
('STU-2024-006', 'Mariama', 'Turay', '2002-04-17', 'F', 'm.turay@student.uni.ac.uk',
'07800 100006', 3, 2024, 'BSc', 'Active'),
('STU-2024-007', 'Alpha', 'Jalloh', '1999-09-25', 'M', 'a.jalloh@student.uni.ac.uk',
'07800 100007', 1, 2023, 'PhD', 'Active'),
('STU-2024-008', 'Isatu', 'Koroma', '2001-01-11', 'F', 'is.koroma@student.uni.ac.uk',
'07800 100008', 4, 2024, 'BSc', 'Active');

INSERT INTO Courses (CourseCode, CourseName, DepartmentID, LecturerID, Credits, Level,
Semester, MaxStudents, Description)
VALUES
('CSD601', 'Research Methods in Computing', 1, 1, 30, 7, 1, 20, 'Quantitative and
qualitative research methods for postgraduate students.'),
('CSD624', 'Advanced Database Management', 1, 1, 30, 7, 1, 20, 'Advanced RDBMS concepts,
query optimisation, security and HA in MS SQL.'),
('CSD612', 'Machine Learning & AI', 1, 2, 30, 7, 2, 20, 'Supervised and unsupervised
learning, neural networks, model evaluation.'),
('MAT501', 'Statistical Data Analysis', 2, 3, 15, 7, 1, 25, 'Applied statistics for
postgraduate research.'),
('CSD401', 'Database Systems Fundamentals', 1, 1, 30, 6, 1, 30, 'Introduction to
relational databases, SQL, and ER modelling.'),
('ENG401', 'Digital Electronics & Microprocessors', 4, 4, 30, 5, 2, 25, 'Logic design,
microcontroller programming, and embedded systems.');




INSERT INTO Enrolments
    (StudentID, CourseID, AcademicYear, Semester, Status)
VALUES
    (4, 2, '2024/2025', 1, 'Active'),  
    (5, 2, '2024/2025', 1, 'Active'),  
    (6, 2, '2024/2025', 1, 'Active'),  
    (8, 2, '2024/2025', 1, 'Active'),  
    (4, 1, '2024/2025', 1, 'Active'),  
    (5, 1, '2024/2025', 1, 'Active'),  
    (7, 4, '2024/2025', 1, 'Active'), 
    (11, 6, '2024/2025', 2, 'Active'); 


-- Assessments for CSD624

INSERT INTO Assessments (CourseID, AssessmentName, AssessmentType, MaxMarks, Weighting,
DueDate)
VALUES
(2, 'Database Design Assignment', 'Coursework', 100, 40.00, '2024-12-01'),
(2, 'Final Written Examination', 'Exam', 100, 60.00, '2025-01-20'),
(1, 'Research Proposal', 'Coursework', 100, 50.00, '2024-11-30'),
(1, 'Final Research Report', 'Coursework', 100, 50.00, '2025-01-15');




-- Grades for CSD624 Assignment (AssessmentID = 1)
INSERT INTO Grades
    (EnrolmentID, AssessmentID, MarksObtained, GradedBy, Comments)
VALUES
(4, 1, 78.50, 1, 'Good ER diagram. Normalisation needs more depth.'),       -- James
(5, 1, 85.00, 1, 'Excellent schema design and clear documentation.'),      -- Fatima
(6, 1, 62.00, 1, 'Acceptable. SQL queries need improvement.'),             -- Mohamed
(7, 1, 91.50, 1, 'Outstanding work. Well-structured and thorough.');       -- Ibrahim


-- Academic Years

INSERT INTO AcademicYears (YearCode, StartDate, EndDate, Sem1Start, Sem1End, Sem2Start,
Sem2End, IsCurrent)
VALUES
('2023/2024', '2023-09-11', '2024-07-31', '2023-09-11', '2024-01-26', '2024-01-29',
'2024-07-31', 0),
('2024/2025', '2024-09-09', '2025-07-31', '2024-09-09', '2025-01-24', '2025-01-27',
'2025-07-31', 1);

-- Rooms

INSERT INTO Rooms (RoomCode, RoomName, Building, Floor, Capacity, RoomType, HasProjector,
HasComputers)
VALUES
('LT-01', 'Lecture Theatre 1', 'Main Building', 0, 120, 'Lecture', 1, 0),
('LT-02', 'Lecture Theatre 2', 'Main Building', 0, 80, 'Lecture', 1, 0),
('SEM-1A', 'Seminar Room 1A', 'Learning Centre', 1, 25, 'Seminar', 1, 0),
('SEM-1B', 'Seminar Room 1B', 'Learning Centre', 1, 25, 'Seminar', 1, 0),
('LAB-CS1','Computer Science Lab 1', 'Tech Hub', 2, 40, 'Lab', 1, 1),
('LAB-CS2','Computer Science Lab 2', 'Tech Hub', 2, 30, 'Lab', 1, 1),
('LAB-NET','Networking Lab', 'Tech Hub', 3, 20, 'Lab', 1, 1);

-- Timetable entries for CSD624 (CourseID=2, AcademicYearID=2)

INSERT INTO Timetable (CourseID, RoomID, LecturerID, AcademicYearID, DayOfWeek, StartTime,
EndTime, SessionType)
VALUES
(2, 1, 1, 2, 1, '09:00', '11:00', 'Lecture'), 
(2, 5, 1, 2, 3, '14:00', '16:00', 'Lab'), 
(1, 3, 1, 2, 2, '10:00', '12:00', 'Lecture'),
(3, 1, 2, 2, 4, '13:00', '15:00', 'Lecture');

-- Sample attendance records
INSERT INTO Attendance
    (StudentID, TimetableID, SessionDate, Status, RecordedBy)
VALUES
(4, 1, '2024-09-16', 'Present', 1),  
(5, 1, '2024-09-16', 'Present', 1),  
(6, 1, '2024-09-16', 'Late', 1),     
(8, 1, '2024-09-16', 'Absent', 1),   
(4, 1, '2024-09-23', 'Present', 1),  
(5, 1, '2024-09-23', 'Present', 1),  
(6, 1, '2024-09-23', 'Present', 1),  
(8, 1, '2024-09-23', 'Excused', 1);  


-- Library Books

INSERT INTO LibraryBooks (ISBN, Title, Author, Publisher, PublishedYear, Edition,
Category, TotalCopies, AvailableCopies, Location)
VALUES
('978-1-292-26198-4', 'Database System Concepts', 'Silberschatz, Korth, Sudarshan',
'McGraw-Hill', 2019, '7th', 'Computing', 3, 2, 'A1-DB-001'),
('978-1-509-30644-3', 'SQL Server 2019 Administration', 'Randolph West', 'Packt', 2020,
'1st', 'Computing', 2, 2, 'A1-DB-002'),
('978-0-13-597197-1', 'The Pragmatic Programmer', 'Thomas & Hunt',
'Addison-Wesley',2019,'20th','Computing',2, 1, 'A2-SE-001'),
('978-0-07-352332-8', 'Introduction to Algorithms', 'Cormen et al.', 'MIT Press', 2022,
'4th', 'Computing', 4, 3, 'A2-AL-001'),
('978-1-119-50926-8', 'Cybersecurity Essentials', 'Charles Brooks', 'Wiley', 2018, '1st',
'Computing', 2, 2, 'A3-SC-001');

-- Library Loans
INSERT INTO LibraryLoans
    (BookID, StudentID, LoanDate, DueDate, ReturnDate, Status)
VALUES
(1, 4, '2024-10-01', '2024-10-15', NULL, 'Active'),          
(4, 5, '2024-10-05', '2024-10-19', '2024-10-18', 'Returned'), 
(2, 6, '2024-09-20', '2024-10-04', NULL, 'Overdue'),          
(3, 8, '2024-10-08', '2024-10-22', NULL, 'Active');           


-- Fee Schedules

INSERT INTO StudentFees (AcademicYearID, ProgrammeLevel, FeeType, Amount, DueDate,
Description)
VALUES
(2, 'MSc', 'Tuition', 9500.00, '2024-10-01', 'MSc annual tuition fee 2024/2025'),
(2, 'MSc', 'Registration', 150.00, '2024-09-09', 'Annual student registration fee'),
(2, 'BSc', 'Tuition', 9250.00, '2024-10-01', 'BSc annual tuition fee 2024/2025'),
(2, 'PhD', 'Tuition', 4800.00, '2024-10-01', 'PhD annual tuition fee 2024/2025');

-- Fee Payments
INSERT INTO FeePayments
    (StudentID, FeeID, AmountPaid, PaymentDate, PaymentMethod, TransactionRef)
VALUES
(4, 1, 9500.00, '2024-09-30', 'BankTransfer', 'TRF-2024-00451'), 
(4, 2, 150.00,   '2024-09-10', 'Card',         'CRD-2024-00112'), 
(5, 1, 5000.00, '2024-09-30', 'Bursary',      'BUR-2024-00023'), 
(5, 1, 4500.00, '2024-10-15', 'BankTransfer', 'TRF-2024-00512'), 
(8, 1, 9500.00, '2024-09-28', 'Scholarship',   'SCH-2024-00007'); 
