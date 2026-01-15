const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    roomType: String,
    price: Number,
    checkIn: Date,
    checkOut: Date,
    guestName: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Booking', bookingSchema);
