import mongoose from 'mongoose';
import SupportTicketModel from '../models/supportTicket.model.js';
import ReportModel from '../models/report.model.js';
import UserModel from '../models/user.model.js';
import AuthSessionModel from '../models/authSession.model.js';
import CallSessionModel from '../models/callSession.model.js';
import AdminLogModel from '../models/adminLog.model.js';

const SEVERE_REASONS = ['Nudity or sexual content', 'Underage user'];

/**
 * Client Queries & Support Helpdesk Controller ("aur client ki querry resolve kreyga")
 */

// GET /api/queries
export const getSupportQueries = async (req, res) => {
    try {
        const {
            query,
            status, // 'all', 'open', 'in_progress', 'resolved', 'closed'
            category, // 'all', 'account', 'billing', 'bug', 'feedback'
            priority, // 'all', 'low', 'medium', 'high'
            page = 1,
            limit = 20
        } = req.query;

        const filter = {};

        if (status && status !== 'all') {
            filter.status = status;
        }

        if (category && category !== 'all') {
            filter.category = category;
        }

        if (priority && priority !== 'all') {
            filter.priority = priority;
        }

        if (query && typeof query === 'string' && query.trim()) {
            const safeQuery = query.trim().slice(0, 50).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Match users
            const users = await UserModel.find({
                $or: [
                    { name: { $regex: safeQuery, $options: 'i' } },
                    { email: { $regex: safeQuery, $options: 'i' } },
                    { username: { $regex: safeQuery, $options: 'i' } }
                ]
            }).select('_id');

            const userIds = users.map(u => u._id);

            filter.$or = [
                { subject: { $regex: safeQuery, $options: 'i' } },
                { message: { $regex: safeQuery, $options: 'i' } },
                { userId: { $in: userIds } }
            ];
        }

        const currentPage = Math.max(1, parseInt(page, 10) || 1);
        const perPage = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (currentPage - 1) * perPage;

        // Exclude orphaned/deleted users so only real user-submitted queries appear
        const [rawTickets, countsAgg] = await Promise.all([
            SupportTicketModel.find(filter)
                .populate({
                    path: 'userId',
                    match: { deletedAt: null, isDeleted: { $ne: true }, role: { $nin: ['admin', 'superadmin'] } },
                    select: 'name username email avatar'
                })
                .populate('resolvedBy', 'name email')
                .sort({ createdAt: -1 })
                .lean(),
            SupportTicketModel.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ])
        ]);

        const realUserTickets = rawTickets.filter((t) => Boolean(t.userId));
        const total = realUserTickets.length;
        const tickets = realUserTickets.slice(skip, skip + perPage);

        const summary = {
            total: 0,
            open: 0,
            in_progress: 0,
            resolved: 0,
            closed: 0
        };

        countsAgg.forEach(c => {
            if (summary[c._id] !== undefined) {
                summary[c._id] = c.count;
            }
        });
        summary.total = summary.open + summary.in_progress + summary.resolved + summary.closed;

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: {
                tickets,
                summary,
                pagination: {
                    total,
                    page: currentPage,
                    limit: perPage,
                    totalPages: Math.ceil(total / perPage) || 1
                }
            },
            message: "Support queries fetched successfully"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// PATCH /api/queries/:ticketId/resolve ("aur client ki querry resolve kreyga")
export const resolveSupportQuery = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { adminResponse, status = 'resolved' } = req.body;

        if (!adminResponse || !adminResponse.trim()) {
            return res.status(400).json({
                success: false,
                statusCode: 400,
                message: "Resolution answer / response is required to resolve query"
            });
        }

        const ticket = await SupportTicketModel.findByIdAndUpdate(
            ticketId,
            {
                adminResponse: adminResponse.trim(),
                status,
                resolvedAt: new Date(),
                resolvedBy: req.user?._id
            },
            { new: true }
        )
        .populate('userId', 'name username email avatar')
        .populate('resolvedBy', 'name email');

        if (!ticket) {
            return res.status(404).json({
                success: false,
                statusCode: 404,
                message: "Support ticket not found"
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: ticket,
            message: `Client query #${ticketId.slice(-6)} resolved successfully`
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// PATCH /api/queries/:ticketId/status
export const updateQueryStatus = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { status } = req.body;

        if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
            return res.status(400).json({
                success: false,
                statusCode: 400,
                message: "Invalid status value"
            });
        }

        const ticket = await SupportTicketModel.findByIdAndUpdate(
            ticketId,
            { status },
            { new: true }
        ).populate('userId', 'name username email avatar');

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: ticket,
            message: "Query status updated"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// DELETE /api/queries/:ticketId
export const deleteSupportQuery = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const ticket = await SupportTicketModel.findByIdAndDelete(ticketId);
        if (!ticket) {
            return res.status(404).json({
                success: false,
                statusCode: 404,
                message: "Support query not found"
            });
        }

        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'DELETE_SUPPORT_TICKET',
                status: 'success',
                details: { ticketId, subject: ticket.subject }
            });
        } catch (e) {}

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: { deleted: true, ticketId },
            message: "Support query deleted permanently"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// GET /api/queries/reports (Abuse complaints with status & severe/underage filter + priority sorting)
export const getAbuseReports = async (req, res) => {
    try {
        const { status = 'all', priority = 'all' } = req.query;
        const filter = {};
        if (status && status !== 'all') {
            filter.status = status;
        }
        if (priority === 'underage') {
            filter.reason = 'Underage user';
        } else if (priority === 'severe') {
            filter.$or = [
                { isHighPriority: true },
                { reason: { $in: SEVERE_REASONS } }
            ];
        }

        const [rawReports, summaryAgg, severeCount, underageCount, escalatedCount] = await Promise.all([
            ReportModel.find(filter)
                .populate('reporter', 'name email username isDeleted deletedAt')
                .populate('reportedUser', 'name email username isBanned isDeleted deletedAt')
                .sort({ priorityScore: -1, createdAt: -1 })
                .limit(100)
                .lean(),
            ReportModel.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            ReportModel.countDocuments({
                $or: [
                    { isHighPriority: true },
                    { reason: { $in: SEVERE_REASONS } }
                ]
            }),
            ReportModel.countDocuments({ reason: 'Underage user' }),
            ReportModel.countDocuments({ reportedToAuthorities: true })
        ]);

        // Hydrate linked CallSession metadata so admins retain timing/endReason evidence even if user deleted account
        const sessionIds = rawReports
            .map((r) => r.callSessionId)
            .filter((id) => id && mongoose.Types.ObjectId.isValid(String(id)));
        const sessionDocs = sessionIds.length > 0
            ? await CallSessionModel.find({ _id: { $in: sessionIds } }).lean()
            : [];
        const sessionMap = new Map(sessionDocs.map((s) => [String(s._id), s]));

        // Ensure "Underage user" always stays on top even for older docs without priorityScore
        const reports = rawReports
            .map((r) => {
                const liveSession = r.callSessionId ? sessionMap.get(String(r.callSessionId)) : null;
                return {
                    ...r,
                    sessionMetadata: r.sessionMetadataSnapshot || (liveSession ? {
                        sessionId: String(liveSession._id),
                        startedAt: liveSession.startedAt,
                        endedAt: liveSession.endedAt || null,
                        duration: liveSession.duration || 0,
                        endReason: liveSession.endReason || null
                    } : null)
                };
            })
            .sort((a, b) => {
                const scoreOf = (r) => {
                    if (r.reason === 'Underage user') return 2;
                    if (r.reason === 'Nudity or sexual content') return 1;
                    return r.priorityScore || 0;
                };
                const diff = scoreOf(b) - scoreOf(a);
                if (diff !== 0) return diff;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

        const summary = {
            total: 0,
            pending: 0,
            reviewed: 0,
            action_taken: 0,
            severe: severeCount,
            underage: underageCount,
            reportedToAuthorities: escalatedCount
        };
        summaryAgg.forEach((item) => {
            summary.total += item.count;
            if (item._id === 'pending') summary.pending = item.count;
            else if (item._id === 'reviewed') summary.reviewed = item.count;
            else if (item._id === 'action_taken' || item._id === 'actioned') summary.action_taken += item.count;
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: { reports, summary },
            message: "Abuse reports fetched"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// GET /api/queries/reports/:reportId (Fetch full report + CallSession metadata + append Admin View Access Log)
export const getAbuseReportDetail = async (req, res) => {
    try {
        const { reportId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(reportId)) {
            return res.status(400).json({ success: false, statusCode: 400, message: "Invalid report ID" });
        }

        const accessEntry = {
            adminId: req.user?._id || null,
            adminEmail: req.user?.email || 'admin@wizz-me.app',
            adminName: req.user?.name || 'Admin',
            action: 'VIEW_REPORT',
            accessedAt: new Date()
        };

        const report = await ReportModel.findByIdAndUpdate(
            reportId,
            { $push: { accessLogs: { $each: [accessEntry], $slice: -100 } } },
            { new: true }
        )
            .populate('reporter', 'name email username isDeleted deletedAt')
            .populate('reportedUser', 'name email username isBanned isDeleted deletedAt')
            .lean();

        if (!report) {
            return res.status(404).json({ success: false, statusCode: 404, message: "Report not found" });
        }

        let sessionMetadata = report.sessionMetadataSnapshot || null;
        if (!sessionMetadata && report.callSessionId && mongoose.Types.ObjectId.isValid(String(report.callSessionId))) {
            const liveSession = await CallSessionModel.findById(report.callSessionId).lean();
            if (liveSession) {
                sessionMetadata = {
                    sessionId: String(liveSession._id),
                    startedAt: liveSession.startedAt,
                    endedAt: liveSession.endedAt || null,
                    duration: liveSession.duration || 0,
                    endReason: liveSession.endReason || null
                };
            }
        }

        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'VIEW_REPORT',
                target: String(report._id),
                details: {
                    reason: report.reason,
                    isHighPriority: Boolean(report.isHighPriority),
                    reportedUser: String(report.reportedUser?._id || report.reportedUser || '')
                }
            });
        } catch (e) {}

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: { ...report, sessionMetadata },
            message: "Report details & access log recorded"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// PATCH /api/queries/reports/:reportId/status
export const updateAbuseReportStatus = async (req, res) => {
    try {
        const { reportId } = req.params;
        const { status, banUser } = req.body;

        if (status && !['pending', 'reviewed', 'action_taken'].includes(status)) {
            return res.status(400).json({
                success: false,
                statusCode: 400,
                message: "Invalid report status"
            });
        }

        const report = await ReportModel.findById(reportId);
        if (!report) {
            return res.status(404).json({
                success: false,
                statusCode: 404,
                message: "Report not found"
            });
        }

        if (status) {
            report.status = status;
        }
        if (banUser === true && report.reportedUser) {
            await UserModel.findByIdAndUpdate(report.reportedUser, { isBanned: true });
            await AuthSessionModel.updateMany({ userId: report.reportedUser }, { revokedAt: new Date() });
            report.status = 'action_taken';
        } else if (banUser === false && report.reportedUser) {
            await UserModel.findByIdAndUpdate(report.reportedUser, { isBanned: false });
        }

        const auditAction = banUser === true
            ? 'BAN_REPORTED_USER'
            : (banUser === false ? 'UNBAN_REPORTED_USER' : 'UPDATE_REPORT_STATUS');

        report.accessLogs = [
            ...(report.accessLogs || []).slice(-99),
            {
                adminId: req.user?._id || null,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: auditAction,
                accessedAt: new Date()
            }
        ];

        await report.save();

        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: auditAction,
                target: String(report._id),
                details: { status: report.status, banUser: Boolean(banUser), reportedUser: String(report.reportedUser) }
            });
        } catch (e) {}

        const updated = await ReportModel.findById(reportId)
            .populate('reporter', 'name email username isDeleted deletedAt')
            .populate('reportedUser', 'name email username isBanned isDeleted deletedAt');

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: updated,
            message: banUser ? "User banned and report marked Action Taken" : "Report status updated"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

// PATCH /api/queries/reports/:reportId/escalation ("Reported to authorities" manual legal escalation marker)
export const updateReportEscalation = async (req, res) => {
    try {
        const { reportId } = req.params;
        const { reportedToAuthorities, reportedToAuthoritiesAt, authorityReferenceNote = '' } = req.body;

        if (typeof reportedToAuthorities !== 'boolean') {
            return res.status(400).json({
                success: false,
                statusCode: 400,
                message: "reportedToAuthorities boolean is required"
            });
        }

        const report = await ReportModel.findById(reportId);
        if (!report) {
            return res.status(404).json({
                success: false,
                statusCode: 404,
                message: "Report not found"
            });
        }

        report.reportedToAuthorities = reportedToAuthorities;
        if (reportedToAuthorities) {
            const parsedDate = reportedToAuthoritiesAt ? new Date(reportedToAuthoritiesAt) : new Date();
            report.reportedToAuthoritiesAt = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
            report.reportedToAuthoritiesBy = req.user?.email || 'admin@wizz-me.app';
            report.authorityReferenceNote = typeof authorityReferenceNote === 'string'
                ? authorityReferenceNote.trim().slice(0, 500)
                : '';
            report.evidenceRetained = true;
        } else {
            report.reportedToAuthoritiesAt = null;
            report.reportedToAuthoritiesBy = null;
            report.authorityReferenceNote = typeof authorityReferenceNote === 'string'
                ? authorityReferenceNote.trim().slice(0, 500)
                : '';
        }

        report.accessLogs = [
            ...(report.accessLogs || []).slice(-99),
            {
                adminId: req.user?._id || null,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: reportedToAuthorities ? 'ESCALATE_AUTHORITIES_YES' : 'ESCALATE_AUTHORITIES_NO',
                accessedAt: new Date()
            }
        ];

        await report.save();

        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'ESCALATE_REPORT_AUTHORITIES',
                target: String(report._id),
                details: {
                    reportedToAuthorities,
                    reportedToAuthoritiesAt: report.reportedToAuthoritiesAt,
                    authorityReferenceNote: report.authorityReferenceNote
                }
            });
        } catch (e) {}

        const updated = await ReportModel.findById(reportId)
            .populate('reporter', 'name email username isDeleted deletedAt')
            .populate('reportedUser', 'name email username isBanned isDeleted deletedAt')
            .lean();

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: updated,
            message: reportedToAuthorities
                ? "Marked as Reported to Authorities"
                : "Authority escalation marker cleared"
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};
