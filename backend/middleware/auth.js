const jwt = require('jsonwebtoken');

module.exports = function authMiddleware(req, res, next) {
const authHeader = req.headers['authorization'];
const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

if (!token) {
return res.status(401).json({ error: 'Access denied: no token provided' });
}

try {
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = decoded; // { userId, username, role }
next();
} catch (err) {
const msg = err.name === 'TokenExpiredError' ? 'Token expired — please log in again'
: 'Invalid token';
return res.status(401).json({ error: msg });
}
};

// Apply to all routes in server.js:
// const auth = require('./middleware/auth');
// app.use('/api/students', auth, require('./routes/students'));
// etc.
