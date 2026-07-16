const { Schema, model } = require('mongoose');

module.exports = model('OrderCounter', new Schema({
    _id: { type: String, required: true },
    value: { type: Number, default: 1 }
}));

