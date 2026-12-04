
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// GET /api/fees/student-balance?search=...
// GET /api/fees/student-balance?studentId=1
router.get('/student-balance', async (req, res) => {
    const search = String(req.query.search || '').trim();
    const studentId = req.query.studentId
        ? Number(req.query.studentId)
        : null;

    if (studentId !== null &&
        (!Number.isInteger(studentId) || studentId <= 0)) {
        return res.status(400).json({
            error: 'A valid studentId is required'
        });
    }

    if (studentId === null && search.length < 2) {
        return res.status(400).json({
            error: 'Provide a valid studentId or a search term of at least two characters'
        });
    }

    try {
        const pool = await poolPromise;
        const request = pool.request();

        let studentFilter = '';

        if (studentId !== null) {
            request.input('studentId', sql.Int, studentId);
            studentFilter = 's.StudentID = @studentId';
        } else {
            request.input('search', sql.NVarChar(200), `%${search}%`);

            studentFilter = `(
                s.StudentNumber LIKE @search
                OR s.FirstName LIKE @search
                OR s.LastName LIKE @search
                OR CONCAT(s.FirstName, ' ', s.LastName) LIKE @search
            )`;
        }

        const result = await request.query(`
            SELECT
                s.StudentID,
                s.StudentNumber,
                s.FirstName,
                s.LastName,
                CONCAT(s.FirstName, ' ', s.LastName) AS StudentName,
                s.ProgrammeLevel,
                f.FeeID,
                f.FeeType,
                f.AcademicYearID,
                f.Amount AS FeeDue,
                f.Currency,
                f.DueDate,
                COALESCE(p.TotalPaid, 0) AS AmountPaid,
                f.Amount - COALESCE(p.TotalPaid, 0) AS Balance
            FROM Students s
            INNER JOIN StudentFees f
                ON (
                    f.ProgrammeLevel = s.ProgrammeLevel
                    OR f.ProgrammeLevel IS NULL
                )
            LEFT JOIN (
                SELECT
                    FeeID,
                    StudentID,
                    SUM(AmountPaid) AS TotalPaid
                FROM FeePayments
                GROUP BY FeeID, StudentID
            ) p
                ON p.FeeID = f.FeeID
                AND p.StudentID = s.StudentID
            WHERE ${studentFilter}
            ORDER BY s.StudentNumber, f.DueDate, f.FeeType;
        `);

        if (result.recordset.length === 0) {
            return res.json([]);
        }

        // Group fee records into one result per student.
        const studentsMap = new Map();

        for (const row of result.recordset) {
            if (!studentsMap.has(row.StudentID)) {
                studentsMap.set(row.StudentID, {
                    StudentID: row.StudentID,
                    StudentNumber: row.StudentNumber,
                    FirstName: row.FirstName,
                    LastName: row.LastName,
                    StudentName: row.StudentName,
                    ProgrammeLevel: row.ProgrammeLevel,
                    BalanceOwing: 0,
                    fees: []
                });
            }

            const student = studentsMap.get(row.StudentID);
            const feeDue = Number(row.FeeDue) || 0;
            const amountPaid = Number(row.AmountPaid) || 0;
            const balance = Number(row.Balance) || 0;

            student.BalanceOwing += balance;

            student.fees.push({
                FeeID: row.FeeID,
                FeeType: row.FeeType,
                AcademicYearID: row.AcademicYearID,
                FeeDue: feeDue,
                AmountPaid: amountPaid,
                Balance: balance,
                Currency: row.Currency,
                DueDate: row.DueDate
            });
        }

        res.json(Array.from(studentsMap.values()));
    } catch (err) {
        console.error('Student fee balance:', err.message);

        res.status(500).json({
            error: 'Failed to load student fee balances'
        });
    }
});


// POST /api/fees/payments
// Body: { studentId, feeId, amountPaid, paymentMethod, transactionRef, notes }
router.post('/payments', async (req, res) => {
    const studentId = Number(req.body.studentId);
    const feeId = Number(req.body.feeId);
    const amountPaid = Number(req.body.amountPaid);

    const {
        paymentMethod,
        transactionRef,
        notes
    } = req.body;

    const allowedMethods = [
        'BankTransfer',
        'Card',
        'Bursary',
        'Cash'
    ];

    if (
        !Number.isInteger(studentId) || studentId <= 0 ||
        !Number.isInteger(feeId) || feeId <= 0 ||
        !Number.isFinite(amountPaid) || amountPaid <= 0 ||
        !allowedMethods.includes(paymentMethod)
    ) {
        return res.status(400).json({
            error: 'Valid studentId, feeId, positive amountPaid and paymentMethod are required'
        });
    }

    try {
        const pool = await poolPromise;

        // Verify the student, fee, and remaining balance before payment.
        const validation = await pool.request()
            .input('studentId', sql.Int, studentId)
            .input('feeId', sql.Int, feeId)
            .query(`
                SELECT
                    s.StudentID,
                    f.FeeID,
                    f.Amount,
                    f.ProgrammeLevel,
                    COALESCE(p.TotalPaid, 0) AS TotalPaid
                FROM Students s
                INNER JOIN StudentFees f
                    ON f.FeeID = @feeId
                    AND (
                        f.ProgrammeLevel = s.ProgrammeLevel
                        OR f.ProgrammeLevel IS NULL
                    )
                LEFT JOIN (
                    SELECT
                        FeeID,
                        StudentID,
                        SUM(AmountPaid) AS TotalPaid
                    FROM FeePayments
                    GROUP BY FeeID, StudentID
                ) p
                    ON p.FeeID = f.FeeID
                    AND p.StudentID = s.StudentID
                WHERE s.StudentID = @studentId;
            `);

        if (validation.recordset.length === 0) {
            return res.status(404).json({
                error: 'Student or applicable fee record not found'
            });
        }

        const fee = validation.recordset[0];
        const balance = Number(fee.Amount) - Number(fee.TotalPaid);

        if (amountPaid > balance + 0.000001) {
            return res.status(400).json({
                error: 'Payment exceeds the outstanding balance'
            });
        }

        const result = await pool.request()
            .input('studentId', sql.Int, studentId)
            .input('feeId', sql.Int, feeId)
            .input('amountPaid', sql.Decimal(12, 2), amountPaid)
            .input('paymentMethod', sql.NVarChar(50), paymentMethod)
            .input('transactionRef', sql.VarChar(100), transactionRef || null)
            .input(
                'recordedBy',
                sql.NVarChar(100),
                req.user?.username || 'system'
            )
            .input('notes', sql.NVarChar(sql.MAX), notes || null)
            .query(`
                INSERT INTO FeePayments (
                    StudentID,
                    FeeID,
                    AmountPaid,
                    PaymentDate,
                    PaymentMethod,
                    TransactionRef,
                    RecordedBy,
                    Notes
                )
                OUTPUT INSERTED.*
                VALUES (
                    @studentId,
                    @feeId,
                    @amountPaid,
                    CAST(GETDATE() AS DATE),
                    @paymentMethod,
                    @transactionRef,
                    @recordedBy,
                    @notes
                );
            `);

        res.status(201).json({
            message: 'Payment recorded successfully',
            payment: result.recordset[0]
        });
    } catch (err) {
        console.error('Record fee payment:', err.message);

        res.status(500).json({
            error: 'Failed to record payment'
        });
    }
});

module.exports = router;
