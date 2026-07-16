const mongoose = require('mongoose');

const spgwSchema = new mongoose.Schema({
    spgwId: { 
        type: String, 
        required: true, 
        unique: true 
    },
    discordUserId: { 
        type: String, 
        required: true 
    },
    discordUsername: { 
        type: String, 
        required: true 
    },
    robloxUserId: { 
        type: String, 
        required: true 
    },
    assetId: { 
        type: Number, 
        required: true 
    },
    pingType: { 
        type: String, 
        required: true,
        enum: ['noping', 'here', 'everyone']
    },
    prize: { 
        type: String, 
        required: true 
    },
    serverInvite: { 
        type: String, 
        required: true 
    },
    serverName: { 
        type: String 
    },
    winners: { 
        type: Number, 
        required: true,
        min: 1
    },
    postAtUnix: { 
        type: Number, 
        required: true 
    },
    status: { 
        type: String, 
        default: 'pending',
        enum: ['pending', 'approved', 'denied', 'posted', 'ended']
    },
    messageId: { 
        type: String 
    },
    channelId: { 
        type: String 
    },
    endDate: {
        type: Number
    },
    hasPriority: { 
        type: Boolean, default: false
    },
    purchaseDate: { 
        type: Number 
    }, 
}, {
    timestamps: true
});

module.exports = mongoose.model('SPGW', spgwSchema);

