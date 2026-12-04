
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// ============================================
// GET /api/departments
// Retrieve all departments
// ============================================

router.get('/', async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                DepartmentID,
                DeptCode
            FROM Departments
            ORDER BY DeptCode;
        `);

        res.json({
            departments: result.recordset
        });

    } catch (err) {
        console.error('Load departments error:', err);

        res.status(500).json({
            error: 'Failed to load departments'
        });
    }
});

// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;
