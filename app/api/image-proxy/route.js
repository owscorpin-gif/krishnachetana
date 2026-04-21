/**
 * Image Proxy API Route
 * 
 * Proxies external images (especially Google Drive/lh3) through our own domain.
 * This eliminates all CSP, CORS, and referrer-policy issues when using custom domains.
 * 
 * Usage: /api/image-proxy?url=<encoded-image-url>
 */
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get('url');

    if (!imageUrl) {
        return new Response('Missing url parameter', { status: 400 });
    }

    // Validate it's a trusted Google URL
    const allowedDomains = [
        'lh3.googleusercontent.com',
        'drive.google.com',
        'images.unsplash.com',
    ];

    let urlObj;
    try {
        urlObj = new URL(imageUrl);
    } catch {
        return new Response('Invalid URL', { status: 400 });
    }

    const isAllowed = allowedDomains.some(d => urlObj.hostname.endsWith(d));
    if (!isAllowed) {
        return new Response('Domain not allowed', { status: 403 });
    }

    try {
        const imageResponse = await fetch(imageUrl, {
            headers: {
                // Google needs this to serve images properly
                'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
            }
        });

        if (!imageResponse.ok) {
            return new Response(`Upstream error: ${imageResponse.status}`, { 
                status: imageResponse.status 
            });
        }

        const contentType = imageResponse.headers.get('content-type') || 'image/jpeg';
        const imageBuffer = await imageResponse.arrayBuffer();

        return new Response(imageBuffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                // Cache for 24 hours on CDN, 1 hour in browser
                'Cache-Control': 'public, max-age=3600, s-maxage=86400',
                'Access-Control-Allow-Origin': '*',
            }
        });
    } catch (err) {
        console.error('[Image Proxy Error]', err.message);
        return new Response('Failed to fetch image', { status: 500 });
    }
}
