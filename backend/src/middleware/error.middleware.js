import { env } from '../config/env.js';
import { reportServerError } from '../utils/monitoring.js';

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    const requestId = req.requestId || 'req_unknown';

    if (err.code === 11000 && err.keyPattern) {
        statusCode = 409;
        const dupField = Object.keys(err.keyPattern)[0];
        if (dupField === 'mobile_Number') {
            message = 'This mobile number is already linked to another account.';
        } else if (dupField === 'email') {
            message = 'An account with this email already exists.';
        } else if (dupField === 'username') {
            message = 'This username is already taken.';
        } else {
            message = 'Duplicate account credential already exists.';
        }
    }

    if (statusCode >= 500) {
        reportServerError(err, {
            statusCode,
            requestId,
            method: req.method,
            path: req.originalUrl,
            userId: req.user?._id
        });
    }

    const responsePayload = {
        success: false,
        statusCode,
        requestId,
        message: (env.NODE_ENV === 'production' && statusCode === 500) 
            ? 'An unexpected internal error occurred' 
            : message,
        errors: err.errors || []
    };

    if (env.NODE_ENV !== 'production' && err.stack) {
        responsePayload.stack = err.stack;
    }

    res.status(statusCode).json(responsePayload);
};

export default errorHandler;
