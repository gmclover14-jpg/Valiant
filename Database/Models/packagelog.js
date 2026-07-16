const { Schema, model } = require('mongoose');

const packageLog = new Schema({
    packageId: {
        type: String,
        required: true,
    },
    packerId: {
        type: String,
        required: true,
    },
    customerUserId: {
        type: String,
        required: true,
    },
    packageName: {
        type: String,
        required: true,
    },
    priceWithTax: {
        type: Number,
        required: true,
    },
    packerEarning: {
        type: Number,
        required: true,
    },
    claimedAt: {
        type: Date,
        default: Date.now,
    },
    paid: {
        type: String,
        required: true,
        default: 'Not Paid',
    },
});

module.exports = model('packagelog', packageLog);
