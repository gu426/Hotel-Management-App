// model/registerschema.js
var mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const registerSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
    },
    lastName: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    phone: {
        type: String,
        required: false,
    },
    address: {
        type: String,
        required: false,
    },
    password: {
        type: String,
        required: true,
    }
}, {
    timestamps: true // This will add createdAt and updatedAt fields
});

// FIX 1: Changed from userSchema to registerSchema
registerSchema.pre("save", function(next) {
    if(!this.isModified("password")){
        return next();
    }
    this.password = bcrypt.hashSync(this.password, 10);
    next();
});

// FIX 2: Changed from userSchema to registerSchema
registerSchema.methods.comparePassword = function(plaintext, callback) {
    // FIX 3: Proper async handling for bcrypt comparison
    const isMatch = bcrypt.compareSync(plaintext, this.password);
    return callback(null, isMatch);
};

// Alternative async version (recommended):
registerSchema.methods.comparePasswordAsync = async function(plaintext) {
    return await bcrypt.compare(plaintext, this.password);
};

const Register = mongoose.model("Register", registerSchema);
module.exports = Register;