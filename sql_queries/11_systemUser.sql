USE StudentManagementDB;
GO

CREATE TABLE dbo.SystemUsers (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(100) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    FullName NVARCHAR(200) NOT NULL,
    Role NVARCHAR(50) NOT NULL DEFAULT 'Admin',
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO



INSERT INTO dbo.SystemUsers
    (Username, PasswordHash, FullName, Role, IsActive)
VALUES
    ('admin', 'PASTE_HASH_HERE',
     'Dr A.J. Fofanah', 'Admin', 1);
GO

