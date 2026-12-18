import mongoose from 'mongoose';

export const REPORT_REASONS = [
    'Nudity or sexual content',
    'Harassment or abusive behavior',
    'Hate speech or discrimination',
    'Underage user',
    'Spam or scam',
    'Something else',
    // Legacy values kept for backwards compatibility
    'inappropriate_content',
    'harassment',
    'spam',
    'fake_profile',
    'other'
];

export const SEVERE_REPORT_REASONS = ['Nudity or sexual content', 'Underage user'];

/**
 * Report Schema — User Abuse & Moderation Complaints
 */
const ReportSchema = new mongoose.Schema({
    reporter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: [true, "Reporter user ID is required"],
        index: true
    },
    reportedUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: [true, "Reported user ID is required"],
        index: true
    },
    callSessionId: {
        type: String,
        default: null,
        index: true
    },
    reason: {
        type: String,
        enum: REPORT_REASONS,
        required: [true, "Report reason is required"]
    },
    details: {
        type: String,
        default: "",
        trim: true,
        maxlength: [1000, "Details cannot exceed 1000 characters"]
    },
    isHighPriority: {
        type: Boolean,
        default: false,
        index: true
    },
    priorityScore: {
        type: Number,
        default: 0, // 2 = Underage user, 1 = Nudity/sexual content, 0 = normal
        index: true
    },
    status: {
        type: String,
        enum: ["pending", "reviewed", "action_taken", "actioned", "dismissed"],
        default: "pending",
        index: true
    },
    evidenceRetained: {
        type: Boolean,
        default: true
    },
    sessionMetadataSnapshot: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    reportedToAuthorities: {
        type: Boolean,
        default: false,
        index: true
    },
    reportedToAuthoritiesAt: {
        type: Date,
        default: null
    },
    reportedToAuthoritiesBy: {
        type: String,
        default: null
    },
    authorityReferenceNote: {
        type: String,
        default: "",
        trim: true,
        maxlength: [500, "Authority note cannot exceed 500 characters"]
    },
    accessLogs: [
        {
            adminId: {
                type: mongoose.Schema.Types.ObjectId,
                default: null
            },
            adminEmail: {
                type: String,
                default: 'admin'
            },
            adminName: {
                type: String,
                default: 'Admin'
            },
            action: {
                type: String,
                default: 'VIEW_REPORT'
            },
            accessedAt: {
                type: Date,
                default: Date.now
            }
        }
    ]
}, {
    timestamps: true
});

const ReportModel = mongoose.model('reports', ReportSchema);
export default ReportModel;
