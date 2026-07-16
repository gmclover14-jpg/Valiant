const { Schema, model } = require('mongoose')

const credit = new Schema({
    user_id: {
        type: String,
        required: true,
    },
    credits: {
        type: String,
        required: true,
    },

});

module.exports = model('credit', credit);
