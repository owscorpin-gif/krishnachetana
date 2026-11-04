"use client";

import { motion } from "framer-motion";

export function Button({
    children,
    onClick,
    variant = "primary",
    className = "",
    style = {},
    type = "button"
}) {
    const baseStyles = "px-8 py-3 rounded-full font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer";

    const variants = {
        primary: "bg-[#F9A465] text-white hover:bg-[#FFCBA4] shadow-[0_8px_30px_rgb(249,164,101,0.2)] hover:shadow-[0_8px_30px_rgb(249,164,101,0.4)]",
        secondary: "bg-[#D4B77C] text-[#4A3F35] hover:bg-[#E2CC9B] shadow-sm",
        outline: "border-2 border-[#C19A6B] text-[#C19A6B] hover:bg-[#C19A6B]/5",
        ghost: "text-[#4A3F35] hover:bg-[#C19A6B]/5",
    };

    return (
        <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type={type}
            onClick={onClick}
            className={`${baseStyles} ${variants[variant]} ${className}`}
            style={{
                border: variant === 'outline' ? '2px solid var(--sandalwood)' : 'none',
                padding: '12px 32px',
                borderRadius: '9999px',
                fontSize: '1rem',
                width: 'fit-content',
                ...style
            }}
        >
            {children}
        </motion.button>
    );
}

export default Button;
