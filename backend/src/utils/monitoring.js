import crypto from 'crypto';
import { env } from '../config/env.js';

const parseSentryDsn = (dsn) => {
    if (!dsn || typeof dsn !== 'string') return null;
    try {
        const parsed = new URL(dsn.trim());
        const publicKey = parsed.username;
        const projectId = parsed.pathname.replace(/^\/+/, '');
        if (!publicKey || !projectId) return null;
        return {
            endpoint: `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`,
            publicKey,
            dsn: dsn.trim()
        };
    } catch {
        return null;
    }
};

const sentryConfig = parseSentryDsn(env.SENTRY_DSN);

/**
 * Structured error logger + lightweight Sentry Envelope reporting when SENTRY_DSN is set.
 * Redacts cookies/headers and runs non-blocking with a 3s timeout.
 */
export const reportServerError = (error, context = {}) => {
    const timestamp = new Date().toISOString();
    const errName = error?.name || 'Error';
    const errMessage = error?.message || String(error || 'Unknown error');
    const eventId = crypto.randomBytes(16).toString('hex');

    console.error(
        JSON.stringify({
            level: 'error',
            timestamp,
            eventId,
            environment: env.NODE_ENV,
            name: errName,
            message: errMessage,
            statusCode: context.statusCode || 500,
            requestId: context.requestId || null,
            method: context.method || null,
            path: context.path || null
        })
    );

    if (!sentryConfig) return;

    const envelopeHeader = JSON.stringify({
        event_id: eventId,
        sent_at: timestamp,
        dsn: sentryConfig.dsn
    });

    const itemHeader = JSON.stringify({ type: 'event' });
    const stackLines = typeof error?.stack === 'string'
        ? error.stack.split('\n').slice(0, 12)
        : [];

    const eventPayload = JSON.stringify({
        event_id: eventId,
        timestamp,
        platform: 'node',
        level: 'error',
        environment: env.NODE_ENV,
        server_name: 'wizz-me-backend',
        exception: {
            values: [
                {
                    type: errName,
                    value: errMessage,
                    stacktrace: stackLines.length > 0 ? { frames: stackLines.map((line) => ({ filename: line.trim() })) } : undefined
                }
            ]
        },
        tags: {
            statusCode: String(context.statusCode || 500),
            method: context.method || 'INTERNAL',
            requestId: context.requestId || 'none'
        },
        extra: {
            path: context.path || null,
            userId: context.userId ? String(context.userId) : null
        }
    });

    const body = `${envelopeHeader}\n${itemHeader}\n${eventPayload}`;

    fetch(sentryConfig.endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-sentry-envelope',
            'X-Sentry-Auth': `Sentry sentry_version=7, sentry_client=wizz-me-node/1.0, sentry_key=${sentryConfig.publicKey}`
        },
        body,
        signal: AbortSignal.timeout(3000)
    }).catch(() => {});
};
