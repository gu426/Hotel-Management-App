const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    image: {
    type: String,
    default: null
},

    roomNumber: {
        type: String,
        required: true,
        unique: true
    },
    roomType: {
        type: String,
        required: true
    },
    pricePerNight: {              // ✅ FIXED
        type: Number,
        required: true
    },
    capacity: {                   // ✅ ADD THIS
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['available', 'occupied'],
        default: 'available'
    },

    description: String
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
