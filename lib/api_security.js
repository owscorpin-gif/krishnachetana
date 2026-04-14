/**
 * API Security Utilities
 * Focus: Sanitization, Validation, and Logging
 */

/**
 * Strips HTML tags and suspicious script-like content from strings.
 * Basic XSS protection.
 */
export function sanitizeString(str) {
    if (typeof str !== 'string') return str;
    
    // 1. Strip HTML tags
    let sanitized = str.replace(/<[^>]*>?/gm, '');
    
    // 2. Escape basic HTML injection characters while PRESERVING URL parameters (& should not be &amp;)
    // React automatically handles prop-based escaping, so we mainly want to prevent tag injection.
    return sanitized
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Deeply sanitizes an object or array of strings.
 */
export function sanitizeInput(data) {
    if (typeof data === 'string') return sanitizeString(data);
    if (Array.isArray(data)) return data.map(val => sanitizeInput(val));
    if (typeof data === 'object' && data !== null) {
        const sanitized = {};
        for (const key in data) {
            sanitized[key] = sanitizeInput(data[key]);
        }
        return sanitized;
    }
    return data;
}

/**
 * Simple schema validator
 * @param {Object} data - Data to validate
 * @param {Object} schema - Expected types/presence { field: 'string' | 'number' | 'boolean' | 'required' }
 */
export function validateSchema(data, schema) {
    const errors = [];
    for (const key in schema) {
        const rule = schema[key];
        const value = data[key];

        if (rule === 'required' && (value === undefined || value === null || value === '')) {
            errors.push(`${key} is required`);
        } else if (value !== undefined && value !== null) {
            if (rule === 'string' && typeof value !== 'string') errors.push(`${key} must be a string`);
            if (rule === 'number' && typeof value !== 'number') errors.push(`${key} must be a number`);
            if (rule === 'boolean' && typeof value !== 'boolean') errors.push(`${key} must be a boolean`);
        }
    }
    return { isValid: errors.length === 0, errors };
}

/**
 * Removes sensitive fields from an object before logging.
 */
export function redactSensitiveData(data) {
    if (typeof data !== 'object' || data === null) return data;
    const sensitiveKeys = ['password', 'token', 'otp', 'secret', 'access_token', 'refresh_token', 'apiKey'];
    const redacted = Array.isArray(data) ? [] : {};

    for (const key in data) {
        if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
            redacted[key] = '[REDACTED]';
        } else if (typeof data[key] === 'object' && data[key] !== null) {
            redacted[key] = redactSensitiveData(data[key]);
        } else {
            redacted[key] = data[key];
        }
    }
    return redacted;
}

import { logSecurityEventToDb } from '@/app/security_actions';

/**
 * Logs security-related events to console and database.
 */
export async function logSecurityEvent(event, metadata = {}) {
    const timestamp = new Date().toISOString();
    console.warn(`[SECURITY EVENT] [${timestamp}] ${event}`, metadata);

    // Persist to DB with redaction
    const redactedMetadata = redactSensitiveData(metadata);
    await logSecurityEventToDb({
        eventType: event,
        severity: metadata.severity || 'info',
        userId: metadata.userId,
        ipAddress: metadata.ipAddress,
        metadata: redactedMetadata
    });
}
/**
 * Centralized secure error handler.
 * Logs the full error details to the security_logs table (server-side)
 * and returns a generic message for the user.
 */
export async function secureHandleError(err, context = {}) {
    const timestamp = new Date().toISOString();
    const errorDetails = {
        message: err.message,
        stack: err.stack,
        code: err.code,
        ...context
    };

    console.error(`[SECURE ERROR] [${timestamp}]`, errorDetails);

    // Persist full error forensics to DB
    await logSecurityEventToDb({
        eventType: 'SYSTEM_ERROR',
        severity: 'high',
        userId: context.userId,
        ipAddress: context.ipAddress,
        metadata: redactSensitiveData(errorDetails)
    });

    // Return sanitized message
    return {
        success: false,
        error: "Something went wrong. Please try again.",
        secure: true
    };
}
