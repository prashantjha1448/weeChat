import express from 'express';
import authMiddleware from '../middleware/auth.middleware.js';
import { getUserNotifications, markNotificationRead } from '../controller/notification.controller.js';

const router = express.Router();

const isNotificationsEnabled = () => process.env.ENABLE_NOTIFICATIONS === 'true';

// Temporary runtime kill-switch: notification system preserved in codebase, disabled at runtime
router.use((req, res, next) => {
    if (!isNotificationsEnabled()) {
        return res.status(503).json({
            success: false,
            disabled: true,
            message: 'Notifications are currently disabled.'
        });
    }
    return next();
});

router.get('/', authMiddleware, getUserNotifications);
router.patch('/:id/read', authMiddleware, markNotificationRead);

export default router;
