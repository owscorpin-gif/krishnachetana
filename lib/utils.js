/** 
 * Krishna Chetana Platform Shared Utilities
 * Centralized formatting and data transformation logic.
 */

/**
 * Ensures that image URLs are directly renderable by the browser.
 * Specifically transforms Google Drive share links into direct view links.
 * 
 * @param {string} url - The raw URL from input or database
 * @returns {string} - The formatted, renderable URL
 */
export const formatImageUrl = (url) => {
    if (!url) return "";
    
    // Handle Google Drive links (drive.google.com or docs.google.com)
    if (url.includes("drive.google.com") || url.includes("docs.google.com")) {
        // Match standard file/d/ID format or ?id=ID format
        // Supports links with trailing /view or ?usp=sharing
        const fileIdMatch = url.match(/\/file\/d\/([^\/\?]+)/) || url.match(/id=([^\/\&]+)/);
        
        if (fileIdMatch && fileIdMatch[1]) {
            // Using the more robust lh3.googleusercontent.com endpoint
            // This bypasses the 'virus scan' warning and provides better performance
            return `https://lh3.googleusercontent.com/d/${fileIdMatch[1]}`;
        }
    }
    
    return url;
};
