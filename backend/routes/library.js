
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// GET /api/library/books?search=database&page=1&limit=20
router.get('/books', async (req, res) => {
  const search = req.query.search || '';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('search', sql.NVarChar(200), `%${search}%`)
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, limit)
      .query(`
        SELECT BookID, ISBN, Title, Author, Publisher,
               PublishedYear, Edition, Category, TotalCopies,
               AvailableCopies, Location, IsDigital
        FROM LibraryBooks
        WHERE Title LIKE @search
           OR Author LIKE @search
           OR ISBN LIKE @search
           OR Category LIKE @search
        ORDER BY Title
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
      `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Load books:', err.message);
    res.status(500).json({ error: 'Failed to load books' });
  }
});

// POST /api/library/loans
// Body: { bookId, studentId, dueDate }
router.post('/loans', async (req, res) => {
  const bookId = Number(req.body.bookId);
  const studentId = Number(req.body.studentId);
  const dueDate = req.body.dueDate;

  if (!Number.isInteger(bookId) || bookId <= 0 ||
      !Number.isInteger(studentId) || studentId <= 0 ||
      !dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return res.status(400).json({ error: 'Valid bookId, studentId and dueDate are required' });
  }

  const transaction = new sql.Transaction(await poolPromise);

  try {
    await transaction.begin();

    const request = new sql.Request(transaction);
    const result = await request
      .input('bookId', sql.Int, bookId)
      .input('studentId', sql.Int, studentId)
      .input('dueDate', sql.Date, dueDate)
      .query(`
        IF NOT EXISTS (
          SELECT 1 FROM Students
          WHERE StudentID = @studentId AND Status = 'Active'
        )
          THROW 50001, 'Active student not found', 1;

        UPDATE LibraryBooks WITH (UPDLOCK)
        SET AvailableCopies = AvailableCopies - 1
        WHERE BookID = @bookId AND AvailableCopies > 0;

        IF @@ROWCOUNT = 0
          THROW 50002, 'Book not found or no copies available', 1;

        INSERT INTO LibraryLoans
          (BookID, StudentID, LoanDate, DueDate, RenewCount, Status, FineDue)
        OUTPUT INSERTED.*
        VALUES
          (@bookId, @studentId, CAST(GETDATE() AS DATE), @dueDate, 0, 'On Loan', 0);
      `);

    await transaction.commit();
    res.status(201).json({
      message: 'Book loan created successfully',
      loan: result.recordset[0]
    });
  } catch (err) {
    await transaction.rollback();
    console.error('Create loan:', err.message);
    res.status(400).json({ error: err.message || 'Failed to create loan' });
  }
});

// GET /api/library/overdue
router.get('/overdue', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        l.LoanID, l.BookID, l.StudentID, l.LoanDate, l.DueDate,
        l.Status, l.FineDue,
        b.Title, b.ISBN,
        s.StudentNumber, s.FirstName, s.LastName,
        DATEDIFF(DAY, l.DueDate, CAST(GETDATE() AS DATE)) AS DaysOverdue
      FROM LibraryLoans l
      INNER JOIN LibraryBooks b ON b.BookID = l.BookID
      INNER JOIN Students s ON s.StudentID = l.StudentID
      WHERE l.ReturnDate IS NULL
        AND l.DueDate < CAST(GETDATE() AS DATE)
        AND l.Status <> 'Returned'
      ORDER BY l.DueDate;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Load overdue loans:', err.message);
    res.status(500).json({ error: 'Failed to load overdue loans' });
  }
});

// PATCH /api/library/loans/:id/return
router.patch('/loans/:id/return', async (req, res) => {
  const loanId = Number(req.params.id);

  if (!Number.isInteger(loanId) || loanId <= 0) {
    return res.status(400).json({ error: 'Invalid loan ID' });
  }

  const transaction = new sql.Transaction(await poolPromise);

  try {
    await transaction.begin();

    const request = new sql.Request(transaction);
    const result = await request
      .input('loanId', sql.Int, loanId)
      .query(`
        DECLARE @bookId INT;

        SELECT @bookId = BookID
        FROM LibraryLoans WITH (UPDLOCK)
        WHERE LoanID = @loanId AND ReturnDate IS NULL;

        IF @bookId IS NULL
          THROW 50003, 'Loan not found or already returned', 1;

        UPDATE LibraryLoans
        SET ReturnDate = CAST(GETDATE() AS DATE),
            Status = 'Returned'
        WHERE LoanID = @loanId;

        UPDATE LibraryBooks
        SET AvailableCopies = AvailableCopies + 1
        WHERE BookID = @bookId;

        SELECT * FROM LibraryLoans WHERE LoanID = @loanId;
      `);

    await transaction.commit();
    res.json({ message: 'Book returned successfully', loan: result.recordset[0] });
  } catch (err) {
    await transaction.rollback();
    console.error('Return book:', err.message);
    res.status(400).json({ error: err.message || 'Failed to return book' });
  }
});

module.exports = router;
