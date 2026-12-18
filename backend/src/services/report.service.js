import mongoose from 'mongoose';
import ReportModel, { REPORT_REASONS, SEVERE_REPORT_REASONS } from '../models/report.model.js';
import UserModel from '../models/user.model.js';
import AuthSessionModel from '../models/authSession.model.js';
import CallSessionModel from '../models/callSession.model.js';
import ApiError from '../utils/ApiError.js';
import { blockUserService } from './block.service.js';

/**
 * Report Service — User Complaints, Auto-Block, Rate-Limiting & Zero-Tolerance Suspension
 */

const REPORT_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours per matched user

export const createReportService = async (reporterId, reportData = {}) => {
    const { reportedUserId, reason, details = '', callSessionId = null } = reportData;

    if (!reportedUserId) {
        throw new ApiError(400, "Reported user ID is required");
    }

    if (reporterId.toString() === reportedUserId.toString()) {
        throw new ApiError(400, "You cannot report yourself");
    }

    if (!reason || !REPORT_REASONS.includes(reason)) {
        throw new ApiError(400, "Please select a valid report reason");
    }

    // 1. Rate-limiting / Abuse prevention: 1 report per callSessionId from same reporter
    if (callSessionId) {
        const existingSessionReport = await ReportModel.findOne({
            reporter: reporterId,
            callSessionId: String(callSessionId)
        });
        if (existingSessionReport) {
            throw new ApiError(429, "You have already submitted a report for this call session.");
        }
    }

    // 2. Cooldown: 1 report per matched user within 24h
    const cooldownSince = new Date(Date.now() - REPORT_COOLDOWN_MS);
    const recentSameUserReport = await ReportModel.findOne({
        reporter: reporterId,
        reportedUser: reportedUserId,
        createdAt: { $gte: cooldownSince }
    });
    if (recentSameUserReport) {
        throw new ApiError(429, "You have already reported this user recently. Our moderation team is reviewing it.");
    }

    // 3. Severe reason classification ("Underage user" = priority 2, "Nudity or sexual content" = priority 1)
    const isHighPriority = SEVERE_REPORT_REASONS.includes(reason);
    const priorityScore = reason === 'Underage user' ? 2 : (reason === 'Nudity or sexual content' ? 1 : 0);

    // Capture immutable call session metadata snapshot when callSessionId resolves
    let sessionMetadataSnapshot = null;
    if (callSessionId && mongoose.Types.ObjectId.isValid(String(callSessionId))) {
        try {
            const sessionDoc = await CallSessionModel.findById(callSessionId).lean();
            if (sessionDoc) {
                sessionMetadataSnapshot = {
                    sessionId: String(sessionDoc._id),
                    startedAt: sessionDoc.startedAt,
                    endedAt: sessionDoc.endedAt || null,
                    duration: sessionDoc.duration || 0,
                    endReason: sessionDoc.endReason || null
                };
            }
        } catch (err) {
            console.warn('[REPORT SESSION SNAPSHOT WARN]', err.message);
        }
    }

    const report = await ReportModel.create({
        reporter: reporterId,
        reportedUser: reportedUserId,
        callSessionId: callSessionId ? String(callSessionId) : null,
        sessionMetadataSnapshot,
        evidenceRetained: true,
        reason,
        details: typeof details === 'string' ? details.trim() : '',
        isHighPriority,
        priorityScore,
        status: 'pending'
    });

    // 4. Auto-block so the reporter is never matched with this user again
    try {
        await blockUserService(reporterId, reportedUserId);
    } catch (err) {
        console.warn('[AUTO-BLOCK ON REPORT WARN]', err.message);
    }

    // 5. Severe Zero-Tolerance Policy: temporarily suspend reported user until admin review
    if (isHighPriority) {
        try {
            await UserModel.findByIdAndUpdate(reportedUserId, { isBanned: true });
            await AuthSessionModel.updateMany({ userId: reportedUserId }, { revokedAt: new Date() });
        } catch (err) {
            console.warn('[SEVERE REPORT AUTO-SUSPEND WARN]', err.message);
        }
    }

    return report;
};

export const getMyReportsService = async (reporterId) => {
    const reports = await ReportModel.find({ reporter: reporterId })
        .populate('reportedUser', 'name username avatar')
        .sort({ createdAt: -1 });

    return reports;
};

export const getAllReportsForAdminService = async (status = "pending", priority = "all") => {
    const filter = status && status !== 'all' ? { status } : {};
    if (priority === 'underage') {
        filter.reason = 'Underage user';
    } else if (priority === 'severe') {
        filter.$or = [
            { isHighPriority: true },
            { reason: { $in: SEVERE_REPORT_REASONS } }
        ];
    }

    const rawReports = await ReportModel.find(filter)
        .populate('reporter', 'name username email isDeleted')
        .populate('reportedUser', 'name username email isBanned isDeleted')
        .sort({ priorityScore: -1, createdAt: -1 });

    return [...rawReports].sort((a, b) => {
        const scoreOf = (r) => {
            if (r.reason === 'Underage user') return 2;
            if (r.reason === 'Nudity or sexual content') return 1;
            return r.priorityScore || 0;
        };
        const diff = scoreOf(b) - scoreOf(a);
        if (diff !== 0) return diff;
        return new Date(b.createdAt) - new Date(a.createdAt);
    });
};
