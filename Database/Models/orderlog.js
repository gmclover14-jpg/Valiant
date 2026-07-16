const { Schema, model } = require('mongoose');

const orderlog = new Schema({
    order_id: {
        type: Number,
        required: true,
    },
    paid: {
        type: String,
        required: true,
    },
    payAmount: {
        type: Number,
        required: true,
    },
    user_id: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = model('orderlog', orderlog);
