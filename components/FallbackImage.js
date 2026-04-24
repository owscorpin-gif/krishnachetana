"use client";

import { formatImageUrl, DEFAULT_FALLBACK_IMAGE } from "@/lib/utils";

export default function FallbackImage({ src, alt, style, className, objectFit = "cover" }) {
    return (
        <img
            src={formatImageUrl(src)}
            alt={alt}
            style={{ 
                width: '100%', 
                height: '100%', 
                objectFit: objectFit,
                ...style 
            }}
            className={className}
            referrerPolicy="no-referrer"
            onError={(e) => {
                e.target.src = DEFAULT_FALLBACK_IMAGE;
                e.target.style.opacity = "0.7";
            }}
        />
    );
}
