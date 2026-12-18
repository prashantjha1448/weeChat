import { z } from 'zod';
import { REPORT_REASONS } from '../models/report.model.js';

/**
 * Report Creation Validation Schema (Zod)
 */
export const createReportSchema = z.object({
    reportedUserId: z.string().trim().min(1, 'Reported user ID is required').max(64),
    reason: z.enum(REPORT_REASONS),
    details: z.string().trim().max(1000, 'Details cannot exceed 1000 characters').optional().default(''),
    callSessionId: z.union([z.string().trim().max(128), z.null()]).optional().default(null)
});
