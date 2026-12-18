import express from 'express';
import { adminAuthMiddleware } from '../middleware/auth.middleware.js';
import {
    getSupportQueries,
    resolveSupportQuery,
    updateQueryStatus,
    deleteSupportQuery,
    getAbuseReports,
    getAbuseReportDetail,
    updateAbuseReportStatus,
    updateReportEscalation
} from '../controllers/query.controller.js';

const router = express.Router();

router.get('/', adminAuthMiddleware, getSupportQueries);
router.patch('/:ticketId/resolve', adminAuthMiddleware, resolveSupportQuery);
router.patch('/:ticketId/status', adminAuthMiddleware, updateQueryStatus);
router.delete('/:ticketId', adminAuthMiddleware, deleteSupportQuery);
router.get('/reports', adminAuthMiddleware, getAbuseReports);
router.get('/reports/:reportId', adminAuthMiddleware, getAbuseReportDetail);
router.patch('/reports/:reportId/status', adminAuthMiddleware, updateAbuseReportStatus);
router.patch('/reports/:reportId/escalation', adminAuthMiddleware, updateReportEscalation);

export default router;
