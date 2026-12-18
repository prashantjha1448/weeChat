import mongoose from 'mongoose';

/**
 * DataDeletionRequest Schema — Logged-out User Data Deletion Requests
 * Processed within 30 days per GDPR / CCPA / Privacy compliance
 */
const DataDeletionRequestSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, "Email address is required"],
        lowercase: true,
        trim: true,
        index: true
    },
    reason: {
        type: String,
        default: "",
        trim: true,
        maxlength: [1000, "Reason cannot exceed 1000 characters"]
    },
    ip: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        enum: ["pending", "in_progress", "completed"],
        default: "pending",
        index: true
    }
}, {
    timestamps: true
});

const DataDeletionRequestModel = mongoose.model('data_deletion_requests', DataDeletionRequestSchema);
export default DataDeletionRequestModel;
