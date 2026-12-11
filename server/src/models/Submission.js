
const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
    fieldId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    label: {
        type: String,
        required: true
    },
    value: {
        type: mongoose.Schema.Types.Mixed,
        default: ''
    }
});

const submissionSchema = new mongoose.Schema({
    form: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Form',
        required: true,
        index: true
    },

    organiser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },

    answers: {
        type: [answerSchema],
        required: true
    },

    paymentStatus: {
        type: String,
        enum: ['not_required', 'pending', 'paid', 'failed'],
        default: 'not_required'
    },

    amount: {
        type: Number,
        default: 0,
        min: 0
    },

    currency: {
        type: String,
        default: null
    },

    stripeCheckoutSessionId: {
        type: String,
        default: null
    },

    stripePaymentIntentId: {
        type: String,
        default: null
    }
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);
