
const express = require('express');
const stripe = require('../config/stripe');
const Submission = require('../models/Submission');

const router = express.Router();

// Stripe sends this event after payment processing.
router.post('/webhook', async (req, res) => {
    const signature = req.headers['stripe-signature'];

    let event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (error) {
        console.error('Stripe webhook signature error:', error.message);
        return res.status(400).send(`Webhook Error: ${error.message}`);
    }

    try {
        if (event.type === 'checkout.session.completed') {
            const session = event.data.object;

            if (session.payment_status === 'paid') {
                await Submission.findOneAndUpdate(
                    { stripeCheckoutSessionId: session.id },
                    {
                        $set: {
                            paymentStatus: 'paid',
                            stripePaymentIntentId:
                                typeof session.payment_intent === 'string'
                                    ? session.payment_intent
                                    : session.payment_intent?.id || null
                        }
                    }
                );
            }
        }

        if (event.type === 'checkout.session.expired') {
            const session = event.data.object;

            await Submission.findOneAndUpdate(
                {
                    stripeCheckoutSessionId: session.id,
                    paymentStatus: 'pending'
                },
                { $set: { paymentStatus: 'failed' } }
            );
        }

        res.json({ received: true });
    } catch (error) {
        console.error('Stripe webhook processing error:', error);
        res.status(500).json({ success: false });
    }
});

router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Stripe routes are loaded.'
    });
});

module.exports = router;
