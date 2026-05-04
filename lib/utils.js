export const DEFAULT_FALLBACK_IMAGE = "https://images.unsplash.com/photo-1604881991720-f91add269bed?auto=format&fit=crop&w=1200&q=80";

/**
 * Ensures that image URLs are directly renderable by the browser.
 * Routes Google Drive / lh3 images through our own image proxy to eliminate
 * CORS, CSP, and referrer-policy issues on custom domains.
 * 
 * @param {string} url - The raw URL from input or database
 * @returns {string} - The formatted, renderable URL
 */
export const formatImageUrl = (url) => {
    if (!url) return "";
    
    const cleanUrl = url.trim();

    // Domains that need to be proxied through our API route
    const needsProxy = (
        cleanUrl.includes("lh3.googleusercontent.com") ||
        cleanUrl.includes("drive.google.com") ||
        cleanUrl.includes("docs.google.com") ||
        cleanUrl.includes("uc?id=")
    );

    if (needsProxy) {
        // First extract/normalize to lh3 format if it's a raw drive.google.com link
        const idMatch = cleanUrl.match(/\/file\/d\/([^\/\?\#\s]+)/) || 
                        cleanUrl.match(/[\?\&]id=([^\/\&\#\s]+)/);
        
        let finalUrl = cleanUrl;
        if (idMatch && idMatch[1]) {
            finalUrl = `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
        }
        
        // Proxy through our own server to avoid CORS/CSP/referrer issues on custom domains
        return `/api/image-proxy?url=${encodeURIComponent(finalUrl)}`;
    }
    
    // For other URLs (unsplash, etc.), return as-is
    return cleanUrl;
};

/**
 * Formats a Google Drive URL to open in 'preview' mode, which provides
 * a clean PDF viewer experience without the full Drive UI.
 * 
 * @param {string} url - The raw Drive URL
 * @returns {string} - The formatted preview URL
 */
export const formatDriveUrl = (url) => {
    if (!url) return "";
    
    const cleanUrl = url.trim();
    if (!cleanUrl.includes("drive.google.com") && !cleanUrl.includes("docs.google.com")) {
        return cleanUrl;
    }

    const idMatch = cleanUrl.match(/\/file\/d\/([^\/\?\#\s]+)/) || 
                    cleanUrl.match(/[\?\&]id=([^\/\&\#\s]+)/);
    
    if (idMatch && idMatch[1]) {
        return `https://drive.google.com/file/d/${idMatch[1]}/preview`;
    }

    return cleanUrl;
};
