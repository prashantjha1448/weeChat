import bcrypt from 'bcryptjs';
import UserModel from '../models/user.model.js';
import ProfileModel from '../models/profile.model.js';
import AdminLogModel from '../models/adminLog.model.js';
import AuthSessionModel from '../models/authSession.model.js';
import CallSessionModel from '../models/callSession.model.js';
import CustomRoomModel from '../models/customRoom.model.js';
import ChatMessageModel from '../models/chatMessage.model.js';
import ReportModel from '../models/report.model.js';
import { parseUserAgent } from '../utils/geoIp.js';
import { normalizeAndValidateMobile } from '../utils/mobileValidation.js';

const formatDuration = (ms) => {
    if (!ms || ms <= 0) return 'Just logged in';
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${mins % 60}m`;
    if (mins > 0) return `${mins} mins`;
    return `${totalSecs} secs`;
};

/**
 * GET /api/users
 * Search and list platform client users
 * Excludes administrators from user list
 */
export const searchUsersAdmin = async (req, res) => {
    try {
        const {
            query,
            role,
            status,
            gender,
            page = 1,
            limit = 20,
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        // Strictly exclude administrator accounts from customer client list
        const filter = {
            deletedAt: null,
            role: { $nin: ['admin', 'superadmin'] }
        };

        if (query && typeof query === 'string' && query.trim()) {
            const safeQuery = query.trim().slice(0, 50).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { name: { $regex: safeQuery, $options: 'i' } },
                { username: { $regex: safeQuery, $options: 'i' } },
                { email: { $regex: safeQuery, $options: 'i' } }
            ];
        }

        if (role && role !== 'all' && ['user', 'moderator'].includes(role)) {
            filter.role = role;
        }

        if (status === 'banned') filter.isBanned = true;
        else if (status === 'active') filter.isBanned = false;

        if (gender && gender !== 'all' && ['male', 'female', 'other'].includes(gender)) {
            filter.gender = gender;
        }

        const currentPage = Math.max(1, parseInt(page, 10) || 1);
        const perPage = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (currentPage - 1) * perPage;

        const allowedSortFields = ['createdAt', 'name', 'username', 'email', 'updatedAt'];
        const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
        const safeSortOrder = sortOrder === 'asc' ? 1 : -1;
        const sortOption = { [safeSortBy]: safeSortOrder };

        const [users, total] = await Promise.all([
            UserModel.find(filter)
                .select('-password -refreshToken')
                .sort(sortOption)
                .skip(skip)
                .limit(perPage),
            UserModel.countDocuments(filter)
        ]);

        const enrichedUsers = users.map(u => {
            const obj = u.toObject();
            if (obj.dob) {
                const birth = new Date(obj.dob);
                const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
                obj.calculatedAge = age && !isNaN(age) ? age : null;
            } else {
                obj.calculatedAge = null;
            }
            return obj;
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: {
                users: enrichedUsers,
                pagination: {
                    total,
                    page: currentPage,
                    limit: perPage,
                    totalPages: Math.ceil(total / perPage) || 1
                }
            },
            message: "Users fetched"
        });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

export const createUserAdmin = async (req, res) => {
    try {
        const { name, username, email, password, gender, dob, mobile_Number, role } = req.body;

        if (!name || !username || !email || !password || !gender) {
            return res.status(400).json({ success: false, statusCode: 400, message: "Required fields missing" });
        }

        const mobileCheck = normalizeAndValidateMobile(mobile_Number);
        if (!mobileCheck.valid) {
            return res.status(400).json({ success: false, statusCode: 400, message: mobileCheck.message });
        }

        const uniquenessOr = [
            { email: email.toLowerCase().trim() },
            { username: username.toLowerCase().trim() }
        ];
        if (mobileCheck.value) {
            uniquenessOr.push({ mobile_Number: mobileCheck.value });
        }

        const existing = await UserModel.findOne({ $or: uniquenessOr });
        if (existing) {
            return res.status(409).json({ success: false, statusCode: 409, message: "Email, username, or mobile number already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const newUser = await UserModel.create({
            name: name.trim(),
            username: username.toLowerCase().trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            gender,
            dob: dob ? new Date(dob) : undefined,
            mobile_Number: mobileCheck.value || undefined,
            role: role === 'moderator' ? 'moderator' : 'user',
            isVerified: true
        });

        // Audit log
        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'CREATE_USER',
                target: String(newUser._id),
                details: { createdEmail: newUser.email, username: newUser.username }
            });
        } catch (e) {}

        const userObj = await UserModel.findById(newUser._id).select('-password -refreshToken');
        return res.status(201).json({ success: true, statusCode: 201, data: userObj, message: "User created" });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

export const updateUserAdmin = async (req, res) => {
    try {
        const { userId } = req.params;
        const { name, username, email, gender, dob, mobile_Number, role } = req.body;

        const user = await UserModel.findById(userId);
        if (!user) return res.status(404).json({ success: false, statusCode: 404, message: "User not found" });

        if (username && username.toLowerCase().trim() !== user.username) {
            const exists = await UserModel.findOne({ username: username.toLowerCase().trim(), _id: { $ne: userId } });
            if (exists) return res.status(409).json({ success: false, statusCode: 409, message: "Username taken" });
            user.username = username.toLowerCase().trim();
        }

        if (email && email.toLowerCase().trim() !== user.email) {
            const exists = await UserModel.findOne({ email: email.toLowerCase().trim(), _id: { $ne: userId } });
            if (exists) return res.status(409).json({ success: false, statusCode: 409, message: "Email in use" });
            user.email = email.toLowerCase().trim();
        }

        if (mobile_Number !== undefined) {
            const mobileCheck = normalizeAndValidateMobile(mobile_Number);
            if (!mobileCheck.valid) {
                return res.status(400).json({ success: false, statusCode: 400, message: mobileCheck.message });
            }
            if (mobileCheck.value) {
                const exists = await UserModel.findOne({ mobile_Number: mobileCheck.value, _id: { $ne: userId } });
                if (exists) return res.status(409).json({ success: false, statusCode: 409, message: "Mobile number in use by another account" });
                user.mobile_Number = mobileCheck.value;
            } else {
                user.mobile_Number = undefined;
            }
        }

        if (name) user.name = name.trim();
        if (gender) user.gender = gender;
        if (dob !== undefined) user.dob = dob ? new Date(dob) : undefined;
        if (role && ['user', 'moderator'].includes(role)) user.role = role;

        await user.save();

        // Audit log
        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'UPDATE_USER',
                target: String(user._id),
                details: { updatedFields: { name, username, email, gender, role } }
            });
        } catch (e) {}

        const updated = await UserModel.findById(userId).select('-password -refreshToken');
        return res.status(200).json({ success: true, statusCode: 200, data: updated, message: "User updated" });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

export const toggleBanUserAdmin = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isBanned } = req.body;

        const user = await UserModel.findById(userId);
        if (!user) return res.status(404).json({ success: false, statusCode: 404, message: "User not found" });

        user.isBanned = Boolean(isBanned);
        await user.save();

        if (user.isBanned) {
            await AuthSessionModel.updateMany({ userId }, { revokedAt: new Date() });
        }

        // Audit log
        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: user.isBanned ? 'BAN_USER' : 'UNBAN_USER',
                target: String(user._id),
                details: { targetEmail: user.email, isBanned: user.isBanned }
            });
        } catch (e) {}

        const updated = await UserModel.findById(userId).select('-password -refreshToken');
        return res.status(200).json({ success: true, statusCode: 200, data: updated, message: `User ${user.isBanned ? 'banned' : 'unbanned'}` });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

export const deleteUserAdmin = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await UserModel.findById(userId);
        if (!user) return res.status(404).json({ success: false, statusCode: 404, message: "User not found" });

        user.deletedAt = new Date();
        await user.save();
        await AuthSessionModel.updateMany({ userId }, { revokedAt: new Date() });

        // Audit log
        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'DELETE_USER',
                target: String(user._id),
                details: { deletedEmail: user.email }
            });
        } catch (e) {}

        return res.status(200).json({ success: true, statusCode: 200, data: null, message: "User deleted" });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

/**
 * GET /api/users/:userId/deep-dive
 * 100% genuine real user audit (Sessions, Devices, Extended Profile, Usage)
 * Never returns hardcoded fake sessions
 */
export const getUserDeepDiveAdmin = async (req, res) => {
    try {
        const { userId } = req.params;
        const [user, profile] = await Promise.all([
            UserModel.findById(userId).select('-password -refreshToken'),
            ProfileModel.findOne({ userId })
        ]);

        if (!user) {
            return res.status(404).json({ success: false, statusCode: 404, message: "User not found" });
        }

        const rawSessions = await AuthSessionModel.find({ userId }).sort({ createdAt: -1 }).limit(30);
        const now = Date.now();

        // Map strictly real sessions with accurate user-agent parsing
        let sessions = rawSessions.map((s) => {
            const uaMeta = parseUserAgent(s.device);
            const loginTime = s.createdAt ? new Date(s.createdAt) : new Date();
            const lastActiveTime = s.updatedAt ? new Date(s.updatedAt) : loginTime;
            const durationMs = Math.max(0, lastActiveTime.getTime() - loginTime.getTime());
            const isCurrentlyActive = !s.revokedAt && (s.expiresAt ? new Date(s.expiresAt).getTime() > now : true);

            return {
                id: s._id,
                deviceRaw: s.device,
                deviceLabel: uaMeta.label || s.device,
                os: uaMeta.os || 'Unknown OS',
                browser: uaMeta.browser || 'Web Browser',
                deviceType: uaMeta.deviceType || 'Desktop',
                ip: s.ip || 'Direct Web Session',
                location: s.location || 'Online',
                loginAt: s.createdAt,
                lastActiveAt: s.updatedAt,
                durationFormatted: isCurrentlyActive && durationMs < 60000 ? 'Active Now' : formatDuration(durationMs),
                status: s.revokedAt ? 'revoked' : (s.expiresAt && new Date(s.expiresAt).getTime() < now ? 'expired' : 'active')
            };
        });

        // Genuine User Age calculation
        let calculatedAge = null;
        if (user.dob) {
            const birth = new Date(user.dob);
            calculatedAge = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        }

        const [
            totalCalls,
            callDurationAgg,
            roomsHosted,
            roomsJoined,
            messagesCount,
            reportsAgainst
        ] = await Promise.all([
            CallSessionModel.countDocuments({ $or: [{ userA: userId }, { userB: userId }] }),
            CallSessionModel.aggregate([
                { $match: { $or: [{ userA: user._id }, { userB: user._id }] } },
                { $group: { _id: null, totalSeconds: { $sum: '$duration' } } }
            ]),
            CustomRoomModel.countDocuments({ hostId: userId }),
            CustomRoomModel.countDocuments({ 'participants.userId': userId }),
            ChatMessageModel.countDocuments({ sender: userId }),
            ReportModel.countDocuments({ reportedUser: userId })
        ]);

        const totalCallSeconds = callDurationAgg[0]?.totalSeconds || 0;
        const totalCallMinutes = Math.round(totalCallSeconds / 60);

        const callWeight = totalCalls * 5;
        const roomWeight = (roomsHosted + roomsJoined) * 4;
        const msgWeight = messagesCount * 1;
        const totalWeight = Math.max(1, callWeight + roomWeight + msgWeight);

        let topFeature = '1-on-1 Video Chat';
        let topPercent = Math.round((callWeight / totalWeight) * 100);

        if (roomWeight > callWeight && roomWeight >= msgWeight) {
            topFeature = 'Group Room Lounges';
            topPercent = Math.round((roomWeight / totalWeight) * 100);
        } else if (msgWeight > callWeight && msgWeight > roomWeight) {
            topFeature = 'Live Chat Messaging';
            topPercent = Math.round((msgWeight / totalWeight) * 100);
        }

        const structuredFeatures = {
            topFeature: {
                name: topFeature,
                percent: topPercent
            },
            oneOnOneCalls: {
                count: totalCalls,
                totalMinutes: totalCallMinutes
            },
            rooms: {
                total: roomsHosted + roomsJoined,
                hosted: roomsHosted,
                joined: roomsJoined
            },
            chatMessages: {
                count: messagesCount
            },
            reportsCount: reportsAgainst,
            totalCalls,
            totalCallMinutes,
            roomsHosted,
            roomsJoined,
            messagesCount,
            reportsAgainst
        };

        return res.status(200).json({
            success: true,
            statusCode: 200,
            data: {
                user: {
                    ...user.toObject(),
                    calculatedAge: calculatedAge && !isNaN(calculatedAge) ? calculatedAge : null
                },
                profile: profile ? profile.toObject() : null,
                sessions,
                featureUsage: structuredFeatures,
                featuresUsage: structuredFeatures
            },
            message: "User audit fetched"
        });
    } catch (err) {
        console.error('[User Deep-Dive Error]:', err);
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};

export const revokeUserSessionAdmin = async (req, res) => {
    try {
        const { userId, sessionId } = req.params;
        const session = await AuthSessionModel.findOneAndUpdate(
            { _id: sessionId, userId },
            { revokedAt: new Date() },
            { new: true }
        );

        if (!session) {
            return res.status(404).json({ success: false, statusCode: 404, message: "Session not found" });
        }

        // Audit log
        try {
            await AdminLogModel.create({
                adminId: req.user?._id,
                adminEmail: req.user?.email || 'admin@wizz-me.app',
                adminName: req.user?.name || 'Admin',
                action: 'REVOKE_SESSION',
                target: `${userId}:${sessionId}`,
                details: { sessionId, device: session.device, ip: session.ip }
            });
        } catch (e) {}

        return res.status(200).json({ success: true, statusCode: 200, data: session, message: "Session revoked successfully" });
    } catch (err) {
        return res.status(500).json({ success: false, statusCode: 500, message: err.message });
    }
};
