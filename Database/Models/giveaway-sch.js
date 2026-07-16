const { Schema, model } = require("mongoose");

const giveawaysSchema = new Schema({
  Guild: String,
  Message: String,
  Channel: String,
  Ended: {
    type: Boolean,
    default: false,
  },
  Prize: String,
  endDate: Date,
  HostedBy: String,
  Entries: {
    type: Array,
    default: [],
  },
  Winners: Number,
});

const GiveawaysModel = model("giveaway", giveawaysSchema);
module.exports = GiveawaysModel;
