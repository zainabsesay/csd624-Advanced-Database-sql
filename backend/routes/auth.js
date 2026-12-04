// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sql, poolPromise } = require('../db');

// POST /api/auth/login
router.post('/login', async (req, res) => {
const { username, password } = req.body;

try {
const pool = await poolPromise;
// Look up user in a SystemUsers table (create separately)
const result = await pool.request()
.input('username', sql.NVarChar, username)
.query(`SELECT UserID, Username, PasswordHash, FullName, Role
FROM SystemUsers WHERE Username = @username AND IsActive = 1`);

const user = result.recordset[0];
if (!user) return res.status(401).json({ error: 'Invalid credentials' });

const valid = await bcrypt.compare(password, user.PasswordHash);
if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

// Issue JWT
const token = jwt.sign(
{ userId: user.UserID, username: user.Username, role: user.Role },
process.env.JWT_SECRET,
{ expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
);

res.json({
token,
user: { userId: user.UserID, username: user.Username,
fullName: user.FullName, role: user.Role },
});
} catch (err) {
res.status(500).json({ error: 'Server error' });
}
});

module.exports = router;