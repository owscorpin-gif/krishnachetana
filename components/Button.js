"use client";

import { motion } from "framer-motion";

export function Button({
    children,
    onClick,
    variant = "primary",
    className = "",
    type = "button"
}) {
    const baseStyles = "px-8 py-3 rounded-full font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer";

    const variants = {
        primary: "bg-[#FF6B00] text-white hover:bg-[#FF9E5E] shadow-lg hover:shadow-[#FF6B00]/40",
        secondary: "bg-[#D4A843] text-[#2D241E] hover:bg-[#F0C15A] shadow-md",
        outline: "border-2 border-[#C19A6B] text-[#C19A6B] hover:bg-[#C19A6B]/10",
        ghost: "text-[#2D241E] hover:bg-[#C19A6B]/5",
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
                width: 'fit-content'
            }}
        >
            {children}
        </motion.button>
    );
}
