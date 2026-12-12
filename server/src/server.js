
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const formRoutes = require('./routes/formRoutes');
const stripeRoutes = require('./routes/stripeRoutes');

const app = express();

const allowedOrigins = [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'https://formpay-frontend.onrender.com'
];

app.use(helmet());

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
}));

app.use(cookieParser());

// Stripe webhook requires the unparsed request body.
app.use('/api/stripe/webhook',
    express.raw({ type: 'application/json' })
);

app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/stripe', stripeRoutes);

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'FormPay API is running'
    });
});

app.use((err, req, res, next) => {
    console.error('Server error:', err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

const PORT = process.env.PORT || 5000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`FormPay API running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error('Database connection failed:', error);
        process.exit(1);
    });
