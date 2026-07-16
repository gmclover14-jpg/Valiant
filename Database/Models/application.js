const mongoose = require('mongoose');
const designerApplicationSchema = new mongoose.Schema({
    applicationId: {
        type: String,
        required: false,
        unique: true
    },
    discordUserId: {
        type: String,
        required: false
    },
    discordUsername: {
        type: String,
        required: false
    },
    robloxUserId: {
        type: String,
        required: false
    },
    robloxUsername: {
        type: String,
        required: false
    },
    robloxProfileUrl: {
        type: String,
        required: false
    },
    robloxAccountCreated: {
        type: String,
        required: false
    },
    inValiantGroup: {
        type: Boolean,
        required: false
    },
    designerFields: {
        type: [String],
        required: false
    },
    userExperience: {
        type: String,
        required: false
    },
    lengthOfDesigning: {
        type: String,
        required: false
    },
    pastWork: {
        type: mongoose.Schema.Types.Mixed,
        required: false
    },
    timezone: {
        type: String,
        required: false
    },
    submissionTerms: {
        type: String,
        required: false
    },
    questionsAndConcerns: {
        type: String,
        required: false
    },
    status: {
        type: String,
        enum: ['in_progress', 'pending', 'accepted', 'denied'],
        default: 'in_progress'
    },
    reviewedBy: {
        type: String,
        default: null
    },
    reviewNotes: {
        type: String,
        default: null
    },
    denialReason: {
        type: String,
        default: null
    },
    submittedAt: {
        type: Date,
        default: Date.now
    },
    reviewedAt: {
        type: Date,
        default: null
    }
});
const supportApplicationSchema = new mongoose.Schema({
    applicationId: {
        type: String,
        required: false,
        unique: true
    },
    discordUserId: {
        type: String,
        required: false
    },
    discordUsername: {
        type: String,
        required: false
    },
    robloxUserId: {
        type: String,
        required: false
    },
    robloxUsername: {
        type: String,
        required: false
    },
    robloxProfileUrl: {
        type: String,
        required: false
    },
    robloxAccountCreated: {
        type: String,
        required: false
    },
    inValiantGroup: {
        type: Boolean,
        required: false
    },
    motivation: {
        type: String,
        required: false
    },
    skillsAndQualities: {
        type: String,
        required: false
    },
    contribution: {
        type: String,
        required: false
    },
    previousExperience: {
        type: String,
        required: false
    },
    whyYouWantToJoin: {
        type: String,
        required: false
    },
    questionsAndConcerns: {
        type: String,
        required: false
    },
    submissionTerms: {
        type: String,
        required: false
    },
    status: {
        type: String,
        enum: ['in_progress', 'pending', 'accepted', 'denied'],
        default: 'in_progress'
    },
    reviewedBy: {
        type: String,
        default: null
    },
    reviewNotes: {
        type: String,
        default: null
    },
    denialReason: {
        type: String,
        default: null
    },
    submittedAt: {
        type: Date,
        default: Date.now
    },
    reviewedAt: {
        type: Date,
        default: null
    }
});

module.exports = {
    DesignerApplication: mongoose.model('DesignerApplication', designerApplicationSchema),
    SupportApplication: mongoose.model('SupportApplication', supportApplicationSchema)
};

