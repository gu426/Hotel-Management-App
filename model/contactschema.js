// model/contactschema.js
var mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
    },
    subject: {
        type: String,
        required: false,
    },
    message: {
        type: String,
        required: true,
    }
});

const Contact = mongoose.model("Contact", contactSchema); // Use "Contact" as model name
module.exports = Contact;