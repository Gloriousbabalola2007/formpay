
const mongoose = require('mongoose');

const fieldSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
        enum: ['text', 'textarea', 'email', 'tel', 'number', 'select', 'checkbox']
    },
    label: {
        type: String,
        required: true,
        trim: true
    },
    required: {
        type: Boolean,
        default: false
    },
    options: {
        type: [String],
        default: []
    }
});

const formSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },
    description: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ''
    },
    category: {
        type: String,
        required: true,
        trim: true
    },
    paymentType: {
        type: String,
        required: true,
        enum: ['free', 'paid']
    },
    price: {
        type: Number,
        default: 0,
        min: 0
    },
    currency: {
        type: String,
        default: null
    },
    paymentProvider: {
        type: String,
        default: null
    },
    fields: {
        type: [fieldSchema],
        required: true,
        validate: {
            validator: fields => fields.length > 0,
            message: 'A form must contain at least one custom field.'
        }
    },
    status: {
        type: String,
        enum: ['draft', 'published'],
        default: 'draft'
    },
    publishedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Form', formSchema);


