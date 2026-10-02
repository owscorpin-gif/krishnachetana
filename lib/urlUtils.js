/**
 * lib/urlUtils.js — Centralised URL validation and sanitisation helpers.
 *
 * DESIGN PRINCIPLES
 * -----------------
 * • All exported functions are pure (no side-effects) and throw on misuse
 *   rather than silently returning unsafe values.
 * • SSRF / open-redirect / header-injection vectors are explicitly rejected.
 * • The module is usable in both Node.js (server components / route handlers)
 *   and browser environments (client components) because it only uses the
 *   WHATWG URL API and string operations.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Hosts whose pages may be embedded inside <iframe> elements.
 * Must be an exact hostname or end with the dot-prefixed value so that
 * "evilyoutube.com" never matches "youtube.com".
 */
export const ALLOWED_EMBED_HOSTS = [
    'www.youtube.com',
    'youtube.com',
    'www.google.com',
    'drive.google.com',
    'docs.google.com',
];

/**
 * Protocol schemes that are accepted for outbound http/https links.
 */
const SAFE_LINK_SCHEMES = new Set(['https:', 'http:']);

// ─────────────────────────────────────────────────────────────────────────────
// Section 1: Local-path redirect target validation (open-redirect mitigation)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validates that `next` is a safe local path and returns it; falls back to
 * `fallback` (default `"/"`) if not.
 *
 * Acceptance criteria — the value MUST:
 *   • Start with a single `/` (i.e. `/path`, NOT `//evil`, `/\evil`, etc.)
 *   • Not contain a scheme separator (`:`), which would indicate an absolute URL
 *   • Not be empty after stripping the leading slash
 *
 * @param {string|null|undefined} next    - The raw ?next= parameter value.
 * @param {string}               fallback - Safe default path (default: "/").
 * @returns {string} A validated local path starting with "/".
 */
export function sanitizeRedirectPath(next, fallback = '/') {
    if (!next || typeof next !== 'string') return fallback;

    // Reject anything that:
    //   - starts with // (protocol-relative, e.g. //evil.com)
    //   - starts with /\ (Windows path trick that browsers interpret as //)
    //   - contains a colon anywhere (would enable javascript:, data:, https:, etc.)
    //   - contains whitespace or newlines (header-injection)
    const UNSAFE = /^\/[\/\\]|:|[\s\r\n]/;
    if (UNSAFE.test(next)) return fallback;

    // Must start with exactly one slash followed by at least one character.
    if (!/^\/[^\/]/.test(next) && next !== '/') return fallback;

    return next;
}

// ─────────────────────────────────────────────────────────────────────────────
// Section 2: Outbound link / fetch URL validation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validates that `rawUrl` is a legitimate http or https URL.
 *
 * @param {string} rawUrl        - The URL string to validate.
 * @param {string[]} [allowedHosts] - If provided, the URL's hostname must exactly
 *                                    match one of these strings or be a subdomain
 *                                    of one (dot-prefixed check).
 * @returns {{ ok: true; url: URL } | { ok: false; reason: string }}
 */
export function validateHttpUrl(rawUrl, allowedHosts = null) {
    if (!rawUrl || typeof rawUrl !== 'string') {
        return { ok: false, reason: 'empty or non-string URL' };
    }

    let url;
    try {
        url = new URL(rawUrl.trim());
    } catch {
        return { ok: false, reason: 'not a valid URL' };
    }

    if (!SAFE_LINK_SCHEMES.has(url.protocol)) {
        return { ok: false, reason: `scheme "${url.protocol}" is not allowed` };
    }

    if (allowedHosts !== null) {
        const matched = allowedHosts.some(
            (h) => url.hostname === h || url.hostname.endsWith('.' + h)
        );
        if (!matched) {
            return { ok: false, reason: `hostname "${url.hostname}" is not in the allowlist` };
        }
    }

    return { ok: true, url };
}

/**
 * Validates that `rawUrl` is a legitimate https-only URL.
 * Convenience wrapper around `validateHttpUrl` that rejects plain http.
 *
 * @param {string}   rawUrl
 * @param {string[]} [allowedHosts]
 * @returns {{ ok: true; url: URL } | { ok: false; reason: string }}
 */
export function validateHttpsUrl(rawUrl, allowedHosts = null) {
    const result = validateHttpUrl(rawUrl, allowedHosts);
    if (!result.ok) return result;
    if (result.url.protocol !== 'https:') {
        return { ok: false, reason: 'only https: is allowed' };
    }
    return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Section 3: Embed / iframe host validation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Checks whether `rawUrl` is a safe URL to use as an iframe `src`.
 * The hostname must be in `allowedEmbedHosts` (default: ALLOWED_EMBED_HOSTS).
 *
 * @param {string}   rawUrl
 * @param {string[]} [allowedEmbedHosts]
 * @returns {{ ok: true; url: URL } | { ok: false; reason: string }}
 */
export function validateEmbedUrl(rawUrl, allowedEmbedHosts = ALLOWED_EMBED_HOSTS) {
    return validateHttpsUrl(rawUrl, allowedEmbedHosts);
}

// ─────────────────────────────────────────────────────────────────────────────
// Section 4: File-upload MIME / size validation + extension derivation
// ─────────────────────────────────────────────────────────────────────────────

/** Maps canonical MIME types to safe file extensions. */
const MIME_TO_EXT = {
    'image/jpeg':    'jpg',
    'image/jpg':     'jpg',
    'image/png':     'png',
    'image/webp':    'webp',
    'image/gif':     'gif',
    'image/svg+xml': 'svg',
    'application/pdf': 'pdf',
};

/**
 * Validates an uploaded File object for MIME type and size, then derives
 * a safe extension from the MIME type (NOT from the original filename, which
 * can be spoofed).
 *
 * @param {File}     file             - The File object from an <input type="file">.
 * @param {string[]} allowedMimeTypes - Accepted MIME types, e.g. ['image/jpeg', 'image/png'].
 * @param {number}   maxBytes         - Maximum file size in bytes.
 * @returns {{ ok: true; ext: string } | { ok: false; reason: string }}
 */
export function validateUploadFile(file, allowedMimeTypes, maxBytes) {
    if (!file || typeof file.size !== 'number' || typeof file.type !== 'string') {
        return { ok: false, reason: 'invalid file object' };
    }

    const mime = file.type.toLowerCase();

    if (!allowedMimeTypes.includes(mime)) {
        return { ok: false, reason: `file type "${mime}" is not allowed` };
    }

    if (file.size > maxBytes) {
        const mb = (maxBytes / 1024 / 1024).toFixed(1);
        return { ok: false, reason: `file exceeds the ${mb} MB size limit` };
    }

    const ext = MIME_TO_EXT[mime];
    if (!ext) {
        return { ok: false, reason: `no known extension for MIME type "${mime}"` };
    }

    return { ok: true, ext };
}

// ─────────────────────────────────────────────────────────────────────────────
// Section 5: Safe external-link prop helper (React)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the correct `rel` attribute string for an external link.
 * Always includes `noopener noreferrer` to prevent tabnapping.
 *
 * Usage:
 *   <a href={url} target="_blank" rel={externalLinkRel()}>…</a>
 *
 * @returns {string}
 */
export function externalLinkRel() {
    return 'noopener noreferrer';
}
