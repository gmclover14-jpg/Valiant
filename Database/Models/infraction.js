const mongoose = require('mongoose');

const infractionSchema = new mongoose.Schema({
    infractionId: {
        type: String,
        unique: true,
        required: true
    },
    userId: String,
    issuedBy: String,
    punishment: String,
    reason: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Infraction', infractionSchema);

