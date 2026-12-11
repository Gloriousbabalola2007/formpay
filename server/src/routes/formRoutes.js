
const express = require('express');
const mongoose = require('mongoose');

const Form = require('../models/Form');
const Submission = require('../models/Submission');
const authMiddleware = require('../middleware/authMiddleware');
const stripe = require('../config/stripe');

const router = express.Router();

// Dashboard statistics — authenticated organiser only
router.get('/stats/overview', authMiddleware, async (req, res, next) => {
    try {
        const ownerId = req.user._id;

        const [
            totalForms,
            publishedForms,
            totalSubmissions,
            totalPayments,
            recentForms,
            recentSubmissions
        ] = await Promise.all([
            Form.countDocuments({ owner: ownerId }),
            Form.countDocuments({ owner: ownerId, status: 'published' }),
            Submission.countDocuments({ organiser: ownerId }),
            Submission.countDocuments({
                organiser: ownerId,
                paymentStatus: 'paid'
            }),
            Form.find({ owner: ownerId })
                .sort({ createdAt: -1 })
                .limit(5),
            Submission.find({ organiser: ownerId })
                .populate('form', 'title')
                .sort({ createdAt: -1 })
                .limit(5)
        ]);

        res.json({
            success: true,
            stats: {
                totalForms,
                publishedForms,
                totalSubmissions,
                totalPayments
            },
            recentForms,
            recentSubmissions
        });
    } catch (error) {
        next(error);
    }
});

// Create a form — authenticated organiser only
router.post('/', authMiddleware, async (req, res, next) => {
    try {
        const {
            title,
            description,
            category,
            paymentType,
            price,
            currency,
            paymentProvider,
            fields
        } = req.body;

        if (!title || !category || !paymentType || !Array.isArray(fields)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide the title, category, payment type and form fields.'
            });
        }

        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Add at least one field to your form.'
            });
        }

        if (!['free', 'paid'].includes(paymentType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment type.'
            });
        }

        if (paymentType === 'paid') {
            if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Paid forms must have a price greater than zero.'
                });
            }

            if (!currency || !paymentProvider) {
                return res.status(400).json({
                    success: false,
                    message: 'Currency and payment provider are required for paid forms.'
                });
            }
        }

        const form = await Form.create({
            owner: req.user._id,
            title: title.trim(),
            description: description || '',
            category,
            paymentType,
            price: paymentType === 'paid' ? Number(price) : 0,
            currency: paymentType === 'paid' ? currency : null,
            paymentProvider: paymentType === 'paid' ? paymentProvider : null,
            fields,
            status: 'draft'
        });

        res.status(201).json({
            success: true,
            message: 'Form created successfully.',
            form
        });
    } catch (error) {
        next(error);
    }
});

// List the authenticated organiser's forms
router.get('/', authMiddleware, async (req, res, next) => {
    try {
        const forms = await Form.find({ owner: req.user._id })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            forms
        });
    } catch (error) {
        next(error);
    }
});

// Retrieve a published form — public route
router.get('/public/:id', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid form ID.'
            });
        }

        const form = await Form.findOne({
            _id: req.params.id,
            status: 'published'
        }).select('-owner');

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found or no longer available.'
            });
        }

        res.json({
            success: true,
            form
        });
    } catch (error) {
        next(error);
    }
});

// Submit a form — public route; supports free and paid forms
router.post('/:id/submissions', async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid form ID.'
            });
        }

        const form = await Form.findOne({
            _id: req.params.id,
            status: 'published'
        });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found or no longer available.'
            });
        }

        const answers = req.body.answers;

        if (!Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide your form answers.'
            });
        }

        const validatedAnswers = [];

        for (const field of form.fields) {
            const answer = answers.find(
                item => String(item.fieldId) === String(field._id)
            );

            const value = answer ? answer.value : '';

            if (field.required && (
                value === '' ||
                value === null ||
                value === undefined ||
                (Array.isArray(value) && value.length === 0)
            )) {
                return res.status(400).json({
                    success: false,
                    message: `${field.label} is required.`
                });
            }

            if (answer) {
                validatedAnswers.push({
                    fieldId: field._id,
                    label: field.label,
                    value
                });
            }
        }

        // PAID FORM — STRIPE CHECKOUT
        if (form.paymentType === 'paid') {
            if (form.paymentProvider !== 'stripe') {
                return res.status(400).json({
                    success: false,
                    message: 'This form does not use Stripe payments.'
                });
            }

            const amount = Number(form.price);
            const currency = String(form.currency || '').toLowerCase();

            if (
                !Number.isFinite(amount) ||
                amount <= 0 ||
                !/^[a-z]{3}$/.test(currency)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'The form has an invalid payment amount or currency.'
                });
            }

            const zeroDecimalCurrencies = [
                'bif', 'clp', 'djf', 'gnf', 'jpy',
                'kmf', 'krw', 'mga', 'pyg', 'rwf',
                'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'
            ];

            const multiplier = zeroDecimalCurrencies.includes(currency)
                ? 1
                : 100;

            const unitAmount = Math.round(amount * multiplier);

            if (!Number.isSafeInteger(unitAmount) || unitAmount <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment amount.'
                });
            }

            const frontendUrl = (
                process.env.FRONTEND_PUBLIC_FORM_URL ||
                'http://127.0.0.1:5500/client/pages/public-form.html'
            ).replace(/\/$/, '');

            const submission = await Submission.create({
                form: form._id,
                organiser: form.owner,
                answers: validatedAnswers,
                paymentStatus: 'pending',
                amount,
                currency
            });

            try {
                const session = await stripe.checkout.sessions.create({
                    mode: 'payment',

                    line_items: [
                        {
                            price_data: {
                                currency,
                                product_data: {
                                    name: form.title
                                },
                                unit_amount: amount
                            },
                            quantity: 1
                        }
                    ],

                    metadata: {
                        formId: form._id.toString(),
                        submissionId: submission._id.toString(),
                        organiserId: form.owner.toString()
                    },

                    success_url: `${frontendUrl}?id=${form._id}&payment=success&session_id={CHECKOUT_SESSION_ID}`,
                    cancel_url: `${frontendUrl}?id=${form._id}&payment=cancelled`
                });
                submission.stripeCheckoutSessionId = session.id;
                await submission.save();

                return res.status(201).json({
                    success: true,
                    message: 'Checkout session created.',
                    checkoutUrl: session.url
                });
            } catch (error) {
                submission.paymentStatus = 'failed';
                await submission.save();
                throw error;
            }
        }

        // FREE FORM SUBMISSION
        const submission = await Submission.create({
            form: form._id,
            organiser: form.owner,
            answers: validatedAnswers,
            paymentStatus: 'not_required',
            amount: 0,
            currency: form.currency || null
        });

        return res.status(201).json({
            success: true,
            message: 'Your response has been submitted successfully.',
            submissionId: submission._id
        });
    } catch (error) {
        next(error);
    }
});

// View submissions for an organiser's own form
router.get('/:id/submissions', authMiddleware, async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid form ID.'
            });
        }

        const form = await Form.findOne({
            _id: req.params.id,
            owner: req.user._id
        });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found.'
            });
        }

        const submissions = await Submission.find({
            form: form._id,
            organiser: req.user._id
        }).sort({ createdAt: -1 });

        res.json({
            success: true,
            submissions
        });
    } catch (error) {
        next(error);
    }
});

// Retrieve one of the organiser's own forms
router.get('/:id', authMiddleware, async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid form ID.'
            });
        }

        const form = await Form.findOne({
            _id: req.params.id,
            owner: req.user._id
        });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found.'
            });
        }

        res.json({
            success: true,
            form
        });
    } catch (error) {
        next(error);
    }
});

// Delete one of the organiser's own forms
router.delete('/:id', authMiddleware, async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid form ID.'
            });
        }

        const form = await Form.findOneAndDelete({
            _id: req.params.id,
            owner: req.user._id
        });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found.'
            });
        }

        await Submission.deleteMany({ form: form._id });

        res.json({
            success: true,
            message: 'Form and its submissions deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

// Publish one of the organiser's own forms
router.patch('/:id/publish', authMiddleware, async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid form ID.'
            });
        }

        const form = await Form.findOne({
            _id: req.params.id,
            owner: req.user._id
        });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: 'Form not found.'
            });
        }

        form.status = 'published';
        form.publishedAt = new Date();

        await form.save();

        res.json({
            success: true,
            message: 'Form published successfully.',
            form
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
