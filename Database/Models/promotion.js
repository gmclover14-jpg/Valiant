const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
    promotionId: {
        type: String,
        required: true,
        unique: true
    },
    userId: {
        type: String,
        required: true
    },
    issuedBy: {
        type: String,
        required: true
    },
    newRankId: {
        type: String,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
    issuedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Promotion', promotionSchema);

