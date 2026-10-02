/**
 * Image Proxy API Route
 *
 * Proxies whitelisted external images through our own domain to eliminate
 * CORS, CSP, and referrer-policy issues on custom domains.
 *
 * Usage: /api/image-proxy?url=<encoded-image-url>
 *
 * SECURITY HARDENING
 * ──────────────────
 * 1. Scheme: only https: is accepted — rejects http:, data:, javascript:, etc.
 * 2. Hostname allowlist: exact match OR dot-prefixed subdomain match.
 *    "evilunsplash.com" does NOT match "unsplash.com".
 * 3. Manual redirect handling (redirect: 'manual') — we validate every redirect
 *    target before following; unlimited opaque follows are rejected.
 * 4. Upstream response: only image/* Content-Type responses are forwarded.
 * 5. Size cap: upstream body is rejected if it exceeds MAX_BYTES.
 * 6. CORS: wildcard '*' removed; replaced with the site's own origin.
 * 7. X-Content-Type-Options: nosniff is set.
 */

/** Maximum proxied image size: 10 MB */
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Exact hostnames permitted as image sources.
 * Subdomains are also accepted via dot-prefix check (see isAllowedHostname).
 */
const ALLOWED_IMAGE_HOSTS = [
    'lh3.googleusercontent.com',
    'drive.google.com',
    'images.unsplash.com',
];

/**
 * Maximum number of redirects we will follow manually.
 * (Prevents redirect loops and SSRF via redirect chains.)
 */
const MAX_REDIRECTS = 3;

/**
 * Returns true iff `hostname` is exactly one of the allowed hosts,
 * or is a subdomain of one (dot-prefix check prevents prefix attacks).
 *
 * @param {string} hostname
 * @returns {boolean}
 */
function isAllowedHostname(hostname) {
    return ALLOWED_IMAGE_HOSTS.some(
        (h) => hostname === h || hostname.endsWith('.' + h)
    );
}

/**
 * Fetches `url` with manual redirect handling, validating every Location
 * header before following. Returns the final Response or throws.
 *
 * @param {string} url
 * @param {number} [hops]
 * @returns {Promise<Response>}
 */
async function fetchWithValidatedRedirects(url, hops = 0) {
    if (hops > MAX_REDIRECTS) {
        throw new Error(`Too many redirects (>${MAX_REDIRECTS})`);
    }

    const response = await fetch(url, {
        redirect: 'manual',
        headers: {
            // Required by Google to serve images correctly.
            'User-Agent':
                'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        },
    });

    // Follow redirects only after re-validating the target.
    if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) throw new Error('Redirect with no Location header');

        let redirectUrl;
        try {
            // Resolve relative redirects against the current URL.
            redirectUrl = new URL(location, url);
        } catch {
            throw new Error(`Invalid redirect Location: ${location}`);
        }

        // Only https: redirects are allowed.
        if (redirectUrl.protocol !== 'https:') {
            throw new Error(
                `Redirect to non-https scheme rejected: ${redirectUrl.protocol}`
            );
        }

        // Hostname must still be in the allowlist.
        if (!isAllowedHostname(redirectUrl.hostname)) {
            throw new Error(
                `Redirect to disallowed host rejected: ${redirectUrl.hostname}`
            );
        }

        return fetchWithValidatedRedirects(redirectUrl.href, hops + 1);
    }

    return response;
}

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get('url');

    if (!imageUrl) {
        return new Response('Missing url parameter', { status: 400 });
    }

    // ── Validate the requested URL ──────────────────────────────────────────

    let urlObj;
    try {
        urlObj = new URL(imageUrl);
    } catch {
        return new Response('Invalid URL', { status: 400 });
    }

    // Only https: is accepted.
    if (urlObj.protocol !== 'https:') {
        return new Response('Only https URLs are allowed', { status: 403 });
    }

    // Hostname must be in the exact allowlist (dot-prefix subdomain check).
    if (!isAllowedHostname(urlObj.hostname)) {
        return new Response('Domain not allowed', { status: 403 });
    }

    // ── Fetch with validated redirect following ─────────────────────────────

    let imageResponse;
    try {
        imageResponse = await fetchWithValidatedRedirects(imageUrl);
    } catch (err) {
        console.error('[Image Proxy] Fetch error:', err.message);
        return new Response(`Proxy error: ${err.message}`, { status: 502 });
    }

    if (!imageResponse.ok) {
        return new Response(`Upstream error: ${imageResponse.status}`, {
            status: imageResponse.status,
        });
    }

    // ── Validate Content-Type — must be image/* ─────────────────────────────

    const contentType = imageResponse.headers.get('content-type') ?? '';
    if (!contentType.startsWith('image/')) {
        return new Response(
            `Upstream returned non-image Content-Type: ${contentType}`,
            { status: 422 }
        );
    }

    // ── Enforce size cap ────────────────────────────────────────────────────

    const contentLength = Number(imageResponse.headers.get('content-length') ?? 0);
    if (contentLength > MAX_BYTES) {
        return new Response('Image exceeds size limit', { status: 413 });
    }

    // Stream the body and check actual byte count (Content-Length can be absent).
    const imageBuffer = await imageResponse.arrayBuffer();
    if (imageBuffer.byteLength > MAX_BYTES) {
        return new Response('Image exceeds size limit', { status: 413 });
    }

    // ── Return hardened response ────────────────────────────────────────────

    const siteOrigin =
        process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ??
        new URL(request.url).origin;

    return new Response(imageBuffer, {
        status: 200,
        headers: {
            'Content-Type': contentType,
            // Cache for 1 hour in browser, 24 hours on CDN.
            'Cache-Control': 'public, max-age=3600, s-maxage=86400',
            // Restrict CORS to our own origin — not wildcard.
            'Access-Control-Allow-Origin': siteOrigin,
            // Prevent MIME-type sniffing.
            'X-Content-Type-Options': 'nosniff',
        },
    });
}
