"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./Button";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "@/components/AuthContext";

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { theme, toggleTheme } = useTheme();
    const { user, logout } = useAuth();

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const navLinks = [
        { name: "Courses", href: "/courses" },
        { name: "Teachers", href: "/teachers" },
        { name: "Learning Paths", href: "/paths" },
        { name: "Library", href: "/library" },
        { name: "Community", href: "/community" },
    ];

    return (
        <nav
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "backdrop-blur-md shadow-md py-3" : "bg-transparent py-5"
                }`}
            style={{
                backgroundColor: isScrolled ? 'var(--nav-bg, rgba(255, 255, 255, 0.9))' : 'transparent',
                borderBottom: isScrolled ? '1px solid var(--border)' : 'none'
            }}
        >
            <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Logo */}
                <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        background: 'linear-gradient(135deg, var(--saffron), var(--gold))',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '1.2rem'
                    }}>
                        KC
                    </div>
                    <span style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.5rem',
                        fontWeight: '700',
                        color: 'var(--foreground)'
                    }}>
                        Krishna Chetana
                    </span>
                </Link>

                {/* Desktop Links */}
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }} className="desktop-links">
                    {navLinks.map((link) => (
                        <Link
                            key={link.name}
                            href={link.href}
                            style={{
                                color: 'var(--foreground)',
                                fontWeight: '500',
                                fontSize: '0.95rem',
                                opacity: 0.8
                            }}
                            className="hover-opacity"
                        >
                            {link.name}
                        </Link>
                    ))}

                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        style={{
                            background: 'none',
                            border: '1px solid var(--border)',
                            padding: '8px',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            fontSize: '1.2rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--foreground)'
                        }}
                    >
                        {theme === "light" ? "🌙" : "☀️"}
                    </button>

                    {user ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                            <Link href={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <img src={user.avatar} alt={user.name} style={{ width: '32px', height: '32px', borderRadius: '50%', border: '2px solid var(--gold)', backgroundColor: 'var(--ivory)' }} />
                                <span style={{ color: 'var(--foreground)', fontSize: '0.9rem', fontWeight: '600' }}>{user.name.split(' ')[0]}</span>
                            </Link>
                            <button onClick={logout} style={{ background: 'none', border: 'none', color: 'var(--saffron)', fontSize: '0.85rem', cursor: 'pointer', fontWeight: '600' }}>
                                Sign Out
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <Link href="/login" style={{ color: 'var(--foreground)', fontSize: '0.9rem', fontWeight: '500' }}>Sign In</Link>
                            <Link href="/signup">
                                <Button variant="primary" style={{ padding: '0.5rem 1.2rem', fontSize: '0.9rem' }}>
                                    Join Now
                                </Button>
                            </Link>
                        </div>
                    )}
                </div>

                {/* Mobile Toggle */}
                <div
                    style={{ cursor: 'pointer', display: 'none' }}
                    className="mobile-toggle"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                >
                    {/* Simple Hamburger icon would go here */}
                    Menu
                </div>
            </div>

            <style jsx>{`
        .hover-opacity:hover {
          opacity: 1 !important;
          color: var(--saffron) !important;
        }
        @media (max-width: 1024px) {
          .desktop-links {
            display: none !important;
          }
          .mobile-toggle {
            display: block !important;
          }
        }
      `}</style>
        </nav>
    );
}
