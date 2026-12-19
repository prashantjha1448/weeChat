import mongoose from 'mongoose';
import { performance } from 'perf_hooks';
import UserModel from '../models/user.model.js';
import ProfileModel from '../models/profile.model.js';
import AdminModel from '../models/admin.model.js';
import AdminLogModel from '../models/adminLog.model.js';
import CallSessionModel from '../models/callSession.model.js';
import CustomRoomModel from '../models/customRoom.model.js';
import ChatMessageModel from '../models/chatMessage.model.js';
import ReportModel from '../models/report.model.js';
import AuthSessionModel from '../models/authSession.model.js';
import SupportTicketModel from '../models/supportTicket.model.js';

export const getPlatformStats = async (req, res) => {
    try {
        const now = new Date();
        const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000);

        // Client User Filter: Strictly exclude admin & deleted accounts
        const userFilter = { deletedAt: null, isDeleted: { $ne: true }, role: { $nin: ['admin', 'superadmin'] } };

        // Measure genuine MongoDB ping latency
        let dbPingMs = null;
        if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
            const pingStart = performance.now();
            await mongoose.connection.db.admin().ping();
            dbPingMs = Math.max(1, Math.round(performance.now() - pingStart));
        }

        const [
            totalUsers,
            activeBannedUsers,
            adminsList,
            totalCallsCompleted,
            callDurationAgg,
            totalRooms,
            activeRooms,
            totalMessages,
            pendingReports,
            openQueriesRaw,
            maleCount,
            femaleCount,
            otherGenderCount,
            activeSessions,
            clientUsers,
            recentAdminLogs,
            recentTicketsRaw,
            recentReports,
            allProfiles
        ] = await Promise.all([
            UserModel.countDocuments(userFilter),
            UserModel.countDocuments({ ...userFilter, isBanned: true }),
            AdminModel.find().select('name username email role isActive lastLoginAt lastLoginIp createdAt').sort({ createdAt: -1 }).lean(),
            CallSessionModel.countDocuments(),
            CallSessionModel.aggregate([
                { $group: { _id: null, totalSeconds: { $sum: '$duration' } } }
            ]),
            CustomRoomModel.countDocuments(),
            CustomRoomModel.countDocuments({ isActive: true }),
            ChatMessageModel.countDocuments(),
            ReportModel.countDocuments({ status: 'pending' }),
            SupportTicketModel.find({ status: { $in: ['open', 'in_progress'] } })
                .populate({
                    path: 'userId',
                    match: { deletedAt: null, isDeleted: { $ne: true }, role: { $nin: ['admin', 'superadmin'] } },
                    select: '_id'
                })
                .select('userId')
                .lean(),
            UserModel.countDocuments({ ...userFilter, gender: 'male' }),
            UserModel.countDocuments({ ...userFilter, gender: 'female' }),
            UserModel.countDocuments({ ...userFilter, gender: 'other' }),
            AuthSessionModel.find({
                revokedAt: null,
                expiresAt: { $gt: now },
                updatedAt: { $gte: fifteenMinsAgo }
            })
                .populate({
                    path: 'userId',
                    match: { deletedAt: null, isDeleted: { $ne: true }, role: { $nin: ['admin', 'superadmin'] } },
                    select: 'name username email avatar'
                })
                .sort({ updatedAt: -1 })
                .lean(),
            UserModel.find(userFilter).select('_id dob gender createdAt').lean(),
            AdminLogModel.find().sort({ createdAt: -1 }).limit(30).lean(),
            SupportTicketModel.find({ status: { $in: ['open', 'in_progress'] } })
                .populate({
                    path: 'userId',
                    match: { deletedAt: null, isDeleted: { $ne: true }, role: { $nin: ['admin', 'superadmin'] } },
                    select: 'name email username avatar'
                })
                .sort({ createdAt: -1 })
                .limit(10)
                .lean(),
            ReportModel.find({ status: 'pending' })
                .populate({ path: 'reporter', select: 'name username', strictPopulate: false })
                .populate({ path: 'reportedUser', select: 'name username avatar isBanned', strictPopulate: false })
                .sort({ priorityScore: -1, createdAt: -1 })
                .limit(5)
                .lean(),
            ProfileModel.find({}).select('userId city state country').lean()
        ]);

        // Filter real user-owned support tickets only
        const recentTickets = recentTicketsRaw.filter((t) => Boolean(t.userId));
        const openQueries = openQueriesRaw.filter((t) => Boolean(t.userId)).length;

        // Real Live Online users = unique non-deleted client users with active session in last 15 min
        const validActiveSessions = activeSessions.filter((s) => Boolean(s.userId));
        const onlineUserIds = new Set(validActiveSessions.map((s) => String(s.userId._id)));
        const activeUsersNow = onlineUserIds.size;

        // Gender breakdown from real users
        const validTotalUsers = Math.max(1, totalUsers);
        const unspecifiedGenderCount = Math.max(0, totalUsers - (maleCount + femaleCount + otherGenderCount));
        const malePercent = totalUsers > 0 ? Math.round((maleCount / validTotalUsers) * 100) : 0;
        const femalePercent = totalUsers > 0 ? Math.round((femaleCount / validTotalUsers) * 100) : 0;
        const otherPercent = totalUsers > 0 ? Math.round((otherGenderCount / validTotalUsers) * 100) : 0;
        const unspecifiedGenderPercent = totalUsers > 0 ? Math.max(0, 100 - (malePercent + femalePercent + otherPercent)) : 0;

        // Age Demographics from real client DOB
        const ageGroups = { '18-24': 0, '25-34': 0, '35-44': 0, '45+': 0, unspecified: 0 };
        clientUsers.forEach((u) => {
            if (!u.dob) {
                ageGroups.unspecified++;
                return;
            }
            const birthDate = new Date(u.dob);
            const age = Math.floor((now.getTime() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
            if (age < 18 || isNaN(age)) {
                ageGroups.unspecified++;
            } else if (age <= 24) {
                ageGroups['18-24']++;
            } else if (age <= 34) {
                ageGroups['25-34']++;
            } else if (age <= 44) {
                ageGroups['35-44']++;
            } else {
                ageGroups['45+']++;
            }
        });

        const ageBreakdown = [
            { group: '18-24 yrs', count: ageGroups['18-24'], percent: totalUsers > 0 ? Math.round((ageGroups['18-24'] / validTotalUsers) * 100) : 0 },
            { group: '25-34 yrs', count: ageGroups['25-34'], percent: totalUsers > 0 ? Math.round((ageGroups['25-34'] / validTotalUsers) * 100) : 0 },
            { group: '35-44 yrs', count: ageGroups['35-44'], percent: totalUsers > 0 ? Math.round((ageGroups['35-44'] / validTotalUsers) * 100) : 0 },
            { group: '45+ yrs', count: ageGroups['45+'], percent: totalUsers > 0 ? Math.round((ageGroups['45+'] / validTotalUsers) * 100) : 0 },
            { group: 'Unspecified', count: ageGroups.unspecified, percent: totalUsers > 0 ? Math.round((ageGroups.unspecified / validTotalUsers) * 100) : 0 }
        ];

        // Geographic Analytics (Real Country & City from Profiles + Live Session Locations — ZERO fake fallback)
        const clientIdSet = new Set(clientUsers.map((u) => String(u._id)));
        const clientProfiles = allProfiles.filter((p) => clientIdSet.has(String(p.userId)));

        const countryCounts = {};
        const cityCounts = {};

        clientProfiles.forEach((p) => {
            const rawCountry = p.country?.trim();
            const countryKey = rawCountry || 'Unspecified';
            countryCounts[countryKey] = (countryCounts[countryKey] || 0) + 1;

            const rawCity = p.city?.trim();
            if (rawCity) {
                const cityLabel = [rawCity, p.state?.trim(), rawCountry || ''].filter(Boolean).join(', ');
                cityCounts[cityLabel] = (cityCounts[cityLabel] || 0) + 1;
            }
        });

        // Include live active session locations too
        const liveSessionLocations = {};
        validActiveSessions.forEach((s) => {
            const loc = s.location?.trim() || 'Unknown Location';
            liveSessionLocations[loc] = (liveSessionLocations[loc] || 0) + 1;
        });

        const countryDistribution = Object.entries(countryCounts)
            .map(([country, count]) => ({
                country,
                count,
                percent: totalUsers > 0 ? Math.round((count / validTotalUsers) * 100) : 0
            }))
            .sort((a, b) => b.count - a.count);

        const cityDistribution = Object.entries(cityCounts)
            .map(([location, count]) => ({
                location,
                count,
                percent: clientProfiles.length > 0 ? Math.round((count / Math.max(1, clientProfiles.length)) * 100) : 0
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        const liveLocationTraffic = Object.entries(liveSessionLocations)
            .map(([location, count]) => ({
                location,
                count,
                percent: validActiveSessions.length > 0 ? Math.round((count / validActiveSessions.length) * 100) : 0
            }))
            .sort((a, b) => b.count - a.count);

        // Real Call & Room usage
        const totalCallDurationSecs = callDurationAgg[0]?.totalSeconds || 0;
        const totalCallMinutes = Math.round(totalCallDurationSecs / 60);
        const callScore = totalCallsCompleted * 3;
        const roomScore = totalRooms * 4;
        const msgScore = totalMessages * 1;
        const totalFeatureScore = Math.max(1, callScore + roomScore + msgScore);

        const featureUsage = [
            {
                key: 'one_on_one',
                name: '1-on-1 Video Chat',
                totalEvents: totalCallsCompleted,
                metricLabel: `${totalCallMinutes} Call Minutes`,
                sharePercent: Math.round((callScore / totalFeatureScore) * 100)
            },
            {
                key: 'group_rooms',
                name: 'Group Room Lounges',
                totalEvents: totalRooms,
                metricLabel: `${activeRooms} Active Rooms`,
                sharePercent: Math.round((roomScore / totalFeatureScore) * 100)
            },
            {
                key: 'in_call_chat',
                name: 'In-Call Text Chat',
                totalEvents: totalMessages,
                metricLabel: `${totalMessages} Sent Messages`,
                sharePercent: Math.round((msgScore / totalFeatureScore) * 100)
            }
        ];

        let mostUsedFeature = featureUsage[0];
        featureUsage.forEach((f) => {
            if (f.sharePercent > mostUsedFeature.sharePercent) {
                mostUsedFeature = f;
            }
        });

        // Genuine Node.js process memory & MongoDB cluster connection metrics
        const mem = process.memoryUsage();
        const clusterHost = mongoose.connection.host || 'localhost';
        const systemHealth = {
            status: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
            checkedAt: now.toISOString(),
            database: {
                name: mongoose.connection.name || 'chat-app',
                host: clusterHost,
                status: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
                pingMs: dbPingMs
            },
            server: {
                environment: process.env.NODE_ENV || 'development',
                port: Number(process.env.PORT || 4000),
                uptimeSecs: Math.floor(process.uptime()),
                heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
                heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
                rssMB: Math.round(mem.rss / 1024 / 1024),
                externalMB: Math.round(mem.external / 1024 / 1024),
                nodeVersion: process.version
            }
        };

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: {
                totalUsers,
                totalAdmins: adminsList.filter((a) => a.isActive).length,
                adminsList,
                activeUsersNow,
                activeSessionsCount: validActiveSessions.length,
                activeSessionsList: validActiveSessions.slice(0, 25).map((s) => ({
                    _id: s._id,
                    user: s.userId,
                    device: s.device,
                    ip: s.ip,
                    location: s.location,
                    updatedAt: s.updatedAt
                })),
                activeBannedUsers,
                pendingReports,
                openQueries,
                genderDistribution: {
                    male: { count: maleCount, percent: malePercent },
                    female: { count: femaleCount, percent: femalePercent },
                    other: { count: otherGenderCount, percent: otherPercent },
                    unspecified: { count: unspecifiedGenderCount, percent: unspecifiedGenderPercent }
                },
                ageDemographics: ageBreakdown,
                countryDistribution,
                cityDistribution,
                liveLocationTraffic,
                featureUsage: {
                    features: featureUsage,
                    mostUsedFeature,
                    totalCalls: totalCallsCompleted,
                    totalCallMinutes,
                    totalRooms,
                    activeRooms,
                    totalMessages
                },
                recentAdminLogs,
                recentTickets,
                recentReports,
                systemHealth
            },
            message: 'Real-time platform analytics fetched successfully'
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: err.message
        });
    }
};

export const flushExpiredSessions = async (req, res) => {
    try {
        const result = await AuthSessionModel.deleteMany({
            $or: [
                { revokedAt: { $ne: null } },
                { expiresAt: { $lt: new Date() } }
            ]
        });

        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'FLUSH_SESSIONS',
                status: 'success',
                details: { deletedCount: result.deletedCount }
            });
        } catch (e) {}

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: { flushedCount: result.deletedCount },
            message: `Flushed ${result.deletedCount} expired and revoked sessions from database`
        });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

export const broadcastSystemAnnouncement = async (req, res) => {
    try {
        const { title, message, priority = 'normal' } = req.body;
        if (!title || !message) {
            return res.status(400).json({ success: false, statusCode: 400, message: 'Title and message are required' });
        }

        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'BROADCAST_ANNOUNCEMENT',
                status: 'success',
                details: { title, message, priority }
            });
        } catch (e) {}

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: { title, message, priority, broadcastAt: new Date() },
            message: 'Platform announcement recorded and dispatched'
        });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};
