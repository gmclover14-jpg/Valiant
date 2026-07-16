const { Schema, model } = require('mongoose')

const editServiceSchema = new Schema({
    Liveries: {
        type: String,
        required: true,
    },
    Clothing: {
        type: String,
        required: true,
    },
    Graphics: {
        type: String,
        required: true,
    },
    Photography: {
        type: String,
        required: true,
    },
    Discord: {
        type: String,
        required: true,
    },
    Bot: {
        type: String,
        required: true,
    },

});

module.exports = model('editService', editServiceSchema);
