    const mongoose = require('mongoose');

    const offerSchema = new mongoose.Schema({
        offerName: {
            type: String,
            required: true
        },
        offerCode: {
            type: String,
            required: true
        },
        offerType: {
            type: String,
            required: true,
        },
        discountValue: {
            type: Number,
            required: true
        },
        startDate: {
            type: Date,
            required: true
        },
        endDate: {
            type: Date,
            required: true
        },
        minStay: {
            type: Number,
            default: null
        },
        maxStay: {
            type: Number,
            default: null
        },
        status: {
            type: String,
            default: 'active'
        },
        description: {
            type: String,
            trim: true
        },
        image: {
            type: String, // Will store the file path or URL
            default: null
        },
        bookingsCount: {
            type: Number,
            default: 0
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        updatedAt: {
            type: Date,
            default: Date.now
        }
    });

    offerSchema.pre('save', function(next) {
        this.updatedAt = Date.now();
        next();
    });

    module.exports = mongoose.model('Offer', offerSchema);