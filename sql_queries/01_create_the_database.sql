-- ============================================================
-- STEP 1: Create the Student Management System Database
-- Author : Dr A.J. Fofanah | CSD624
-- ============================================================

USE master;
GO

-- Drop if it already exists (development/reset scenario)
IF EXISTS (SELECT 1 FROM sys.databases WHERE name = 'StudentManagementDB')
BEGIN
ALTER DATABASE StudentManagementDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
DROP DATABASE StudentManagementDB;
END
GO

-- Create the database
CREATE DATABASE StudentManagementDB
ON PRIMARY (
NAME = 'SMS_Data',
FILENAME = 'C:\SQLData\StudentManagementDB.mdf',
SIZE = 256MB,
MAXSIZE = UNLIMITED,
FILEGROWTH = 64MB
)
LOG ON (
NAME = 'SMS_Log',
FILENAME = 'C:\SQLData\StudentManagementDB_log.ldf',
SIZE = 64MB,
MAXSIZE = 4096MB,
FILEGROWTH = 32MB
);
GO

-- Set recovery model and compatibility level
ALTER DATABASE StudentManagementDB SET RECOVERY FULL;
ALTER DATABASE StudentManagementDB SET COMPATIBILITY_LEVEL = 150;
GO

-- Switch to the new database
USE StudentManagementDB;
GO

-- Confirm creation
SELECT name, state_desc, recovery_model_desc, compatibility_level
FROM sys.databases
WHERE name = 'StudentManagementDB';

