import NotificationModel from '../models/notification.model.js';

/**
 * Notification Service — User In-App & Push Notifications
 * Currently disabled unless ENABLE_NOTIFICATIONS=true
 */

export const createNotificationService = async (userId, title, body, type = "system") => {
    if (process.env.ENABLE_NOTIFICATIONS !== 'true') {
        return null;
    }

    const notification = await NotificationModel.create({
        userId,
        title,
        body,
        type
    });

    return notification;
};

export const getUserNotificationsService = async (userId, limit = 20) => {
    if (process.env.ENABLE_NOTIFICATIONS !== 'true') {
        return [];
    }

    const notifications = await NotificationModel.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit);

    return notifications;
};

export const markNotificationReadService = async (notificationId, userId) => {
    if (process.env.ENABLE_NOTIFICATIONS !== 'true') {
        return null;
    }

    const updated = await NotificationModel.findOneAndUpdate(
        { _id: notificationId, userId },
        { isRead: true },
        { new: true }
    );

    return updated;
};
