const mongoose = require("mongoose");

const RaffleSchema = new mongoose.Schema({
  Guild: String,
  Channel: String,
  Message: String,

  Entries: [
    {
      discordId: String,
      robloxId: String,
      entries: Number,
    },
  ],

  Ended: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model("raffles", RaffleSchema);

