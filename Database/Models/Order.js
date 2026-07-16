const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    channelId: String,
    userId: String,
    messageId: String,
    budget: { type: String, default: 'Pending' },
    description: { type: String, default: 'Pending' },
    quantity: { type: String, default: 'Pending' },
    deadline: { type: String, default: 'Pending' },
    completedFields: {
        budget: { type: Boolean, default: false },
        description: { type: Boolean, default: false },
        quantity: { type: Boolean, default: false },
        deadline: { type: Boolean, default: false }
    },
    finalized: { type: Boolean, default: false },
    claimedBy: { type: String, default: null }
});

module.exports = mongoose.model('Order', orderSchema);

