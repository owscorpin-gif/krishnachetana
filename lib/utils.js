export const DEFAULT_FALLBACK_IMAGE = "https://images.unsplash.com/photo-1604881991720-f91add269bed?auto=format&fit=crop&w=1200&q=80";

/**
 * Ensures that image URLs are directly renderable by the browser.
 * Specifically transforms Google Drive share links into direct view links.
 * 
 * @param {string} url - The raw URL from input or database
 * @returns {string} - The formatted, renderable URL
 */
export const formatImageUrl = (url) => {
    if (!url) return "";
    
    const cleanUrl = url.trim();

    // Handle Google Drive links (drive.google.com, docs.google.com, or uc?id=)
    if (
        cleanUrl.includes("drive.google.com") || 
        cleanUrl.includes("docs.google.com") || 
        cleanUrl.includes("googleusercontent.com") ||
        cleanUrl.includes("uc?id=")
    ) {
        // Match standard file/d/ID format, ?id=ID format, or uc?id=ID format
        const idMatch = cleanUrl.match(/\/file\/d\/([^\/\?\#\s]+)/) || 
                        cleanUrl.match(/[\?&]id=([^\/\&\#\s]+)/);
        
        if (idMatch && idMatch[1]) {
            // Using the robust lh3.googleusercontent.com endpoint for direct image access
            return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
        }
        
        // If it's a Drive link but we can't parse the ID, return as-is
        return cleanUrl;
    }
    
    // Default fallback to raw URL
    return cleanUrl;
};
