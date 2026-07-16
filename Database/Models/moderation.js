const mongoose = require('mongoose');
const { randomUUID } = require('crypto');
const warningSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    moderatorId: { type: String, required: true },
    reason: { type: String, default: 'No reason provided' },
    timestamp: { type: Date, default: Date.now },
    warnId: { type: String, required: true, unique: true, default: () => randomUUID() }
});
const muteSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    moderatorId: { type: String, required: true },
    reason: { type: String, default: 'No reason provided' },
    isPermanent: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
    timestamp: { type: Date, default: Date.now },
    active: { type: Boolean, default: true }
});
const modActionSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    moderatorId: { type: String, required: true },
    action: { type: String, required: true },
    reason: { type: String, default: 'No reason provided' },
    duration: { type: String, default: null },
    timestamp: { type: Date, default: Date.now },
    caseId: { type: Number, required: false}
});
warningSchema.index({ guildId: 1, userId: 1 });
muteSchema.index({ guildId: 1, userId: 1, active: 1 });
modActionSchema.index({ guildId: 1, userId: 1 });

const Warning = mongoose.model('Warning', warningSchema);
const Mute = mongoose.model('Mute', muteSchema);
const ModAction = mongoose.model('ModAction', modActionSchema);

module.exports = { Warning, Mute, ModAction };

