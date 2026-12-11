
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
};

function createToken(userId) {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
}

function publicUser(user) {
    return {
        id: user._id,
        fullName: user.fullName,
        email: user.email
    };
}

router.post('/register', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please complete all required fields.'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 6 characters.'
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        res.cookie('formpay_token', createToken(user._id), cookieOptions);

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            user: publicUser(user)
        });
    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to create account.'
        });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({
            email: String(email || '').toLowerCase().trim()
        }).select('+password');

        if (!user || !(await bcrypt.compare(password || '', user.password))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        res.cookie('formpay_token', createToken(user._id), cookieOptions);

        return res.json({
            success: true,
            message: 'Login successful.',
            user: publicUser(user)
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to log in.'
        });
    }
});

router.post('/logout', (req, res) => {
    res.clearCookie('formpay_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/'
    });

    res.json({ success: true, message: 'Logged out successfully.' });
});

router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Account not found.'
            });
        }

        res.json({ success: true, user: publicUser(user) });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Unable to verify session.'
        });
    }
});

module.exports = router;
