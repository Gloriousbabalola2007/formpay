
const jwt = require('jsonwebtoken');

module.exports = function authMiddleware(req, res, next) {
    const token = req.cookies?.formpay_token;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Please log in to continue.'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { _id: decoded.userId };
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Your session has expired. Please log in again.'
        });
    }
};
