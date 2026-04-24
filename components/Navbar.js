"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./Button";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "@/components/AuthContext";
import { formatImageUrl } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { theme, toggleTheme } = useTheme();
    const { user, profile, isSuperAdmin, logout, isAdmin } = useAuth();
    const [notificationCount, setNotificationCount] = useState(0);

    useEffect(() => {
        if (isAdmin && user) {
            fetchNotifications();
            // Optional: Set up real-time listener or polling
            const interval = setInterval(fetchNotifications, 60000); 
            return () => clearInterval(interval);
        }
    }, [isAdmin, user]);

    const fetchNotifications = async () => {
        try {
            const { count, error } = await supabase
                .from('notifications')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id)
                .eq('is_read', false);
            
            if (!error) setNotificationCount(count || 0);
        } catch (err) {
            console.error("Error fetching notification count:", err);
        }
    };

    const NotificationBadge = () => {
        if (notificationCount === 0) return null;
        return (
            <span style={{
                backgroundColor: 'var(--maroon)',
                color: 'white',
                borderRadius: '50%',
                width: '18px',
                height: '18px',
                fontSize: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '900',
                border: '2px solid var(--nav-bg)'
            }}>
                {notificationCount > 9 ? '9+' : notificationCount}
            </span>
        );
    };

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
        { name: "Book a Yajna", href: "/services" },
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
                {/* Left: Logo */}
                <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-start' }}>
                    <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem', zIndex: 100 }}>
                    <img 
                        src="/logo.png" 
                        alt="Krishna Chetana Logo" 
                        style={{ 
                            height: isScrolled ? '55px' : '150px', 
                            transition: 'height 0.4s ease-in-out',
                            width: 'auto', 
                            objectFit: 'contain', 
                            padding: '5px 0' 
                        }} 
                    />
                    <span style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.5rem',
                        fontWeight: '700',
                        color: 'var(--foreground)'
                    }}>
                        Krishna Chetana
                    </span>
                    </Link>
                </div>

                {/* Center: Desktop Links */}
                <div className="desktop-links" style={{ flex: 2, display: 'flex', justifyContent: 'center', gap: '2.5rem', alignItems: 'center' }}>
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
                </div>

                {/* Right: Actions & Auth */}
                <div className="desktop-links" style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: '1.5rem', alignItems: 'center' }}>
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
                            {isAdmin && (
                                <Link
                                    href="/admin/dashboard"
                                    style={{
                                        position: 'relative',
                                        color: 'var(--saffron)',
                                        fontWeight: '700',
                                        fontSize: '0.85rem',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05rem',
                                        padding: '6px 12px',
                                        border: '1px solid var(--saffron)',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px'
                                    }}
                                >
                                    Admin Gateway
                                    <NotificationBadge />
                                </Link>
                            )}
                            <Link href={isSuperAdmin ? "/superadmin/dashboard" : "/dashboard"} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <img
                                    src={formatImageUrl(profile?.avatar_url || user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`)}
                                    alt={profile?.full_name || user.user_metadata?.full_name || user.email}
                                    style={{ width: '32px', height: '32px', borderRadius: '50%', border: '2px solid var(--gold)', backgroundColor: 'var(--ivory)' }}
                                    referrerPolicy="no-referrer"
                                />
                                <span style={{ color: 'var(--foreground)', fontSize: '0.9rem', fontWeight: '600' }}>
                                    {(profile?.full_name || user.user_metadata?.full_name || user.email || '').split(' ')[0]}
                                </span>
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

                {/* Mobile Toggle & Actions */}
                <div className="mobile-only-header" style={{ display: 'none', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={toggleTheme}
                        style={{
                            background: 'none',
                            border: '1px solid var(--border)',
                            padding: '6px',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--foreground)'
                        }}
                    >
                        {theme === "light" ? "🌙" : "☀️"}
                    </button>
                    <div
                        style={{ cursor: 'pointer', width: '30px', height: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 101 }}
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    >
                        <motion.span animate={{ rotate: isMobileMenuOpen ? 45 : 0, y: isMobileMenuOpen ? 9 : 0 }} style={{ height: '2px', backgroundColor: 'var(--foreground)', width: '100%', borderRadius: '2px' }} />
                        <motion.span animate={{ opacity: isMobileMenuOpen ? 0 : 1 }} style={{ height: '2px', backgroundColor: 'var(--foreground)', width: '100%', borderRadius: '2px' }} />
                        <motion.span animate={{ rotate: isMobileMenuOpen ? -45 : 0, y: isMobileMenuOpen ? -9 : 0 }} style={{ height: '2px', backgroundColor: 'var(--foreground)', width: '100%', borderRadius: '2px' }} />
                    </div>
                </div>
            </div>

            {/* Mobile Menu Drawer */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsMobileMenuOpen(false)}
                            style={{
                                position: 'fixed',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: 'rgba(0,0,0,0.5)',
                                backdropFilter: 'blur(4px)',
                                zIndex: 90
                            }}
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            style={{
                                position: 'fixed',
                                top: 0,
                                right: 0,
                                width: '280px',
                                height: '100vh',
                                backgroundColor: 'var(--nav-bg)',
                                color: 'var(--foreground)',
                                padding: '80px 2rem 2rem',
                                zIndex: 99,
                                borderLeft: '1px solid var(--border)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2rem'
                            }}
                        >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.name}
                                        href={link.href}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        style={{
                                            fontSize: '1.2rem',
                                            fontWeight: '600',
                                            color: 'var(--foreground)',
                                            textDecoration: 'none'
                                        }}
                                    >
                                        {link.name}
                                    </Link>
                                ))}
                            </div>

                            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0' }} />

                            <div style={{ marginTop: 'auto' }}>
                                {user ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                        <Link
                                            href={isSuperAdmin ? "/superadmin/dashboard" : "/dashboard"}
                                            onClick={() => setIsMobileMenuOpen(false)}
                                            style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}
                                        >
                                            <img
                                                src={formatImageUrl(profile?.avatar_url || user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`)}
                                                alt={profile?.full_name || user.user_metadata?.full_name || user.email}
                                                style={{ width: '40px', height: '40px', borderRadius: '50%', border: '2px solid var(--gold)', backgroundColor: 'var(--ivory)' }}
                                                referrerPolicy="no-referrer"
                                            />
                                            <div>
                                                <div style={{ fontWeight: '700', fontSize: '1rem' }}>{profile?.full_name || user.user_metadata?.full_name || user.email}</div>
                                                <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>{user.email}</div>
                                            </div>
                                        </Link>
                                        {isAdmin && (
                                            <Link href="/admin/dashboard" onClick={() => setIsMobileMenuOpen(false)}>
                                                <Button variant="primary" style={{ width: '100%', backgroundColor: 'var(--maroon)' }}>
                                                    Admin Gateway
                                                </Button>
                                            </Link>
                                        )}
                                        <Button variant="outline" onClick={() => { logout(); setIsMobileMenuOpen(false); }} style={{ width: '100%' }}>
                                            Sign Out
                                        </Button>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                                            <Button variant="outline" style={{ width: '100%' }}>Sign In</Button>
                                        </Link>
                                        <Link href="/signup" onClick={() => setIsMobileMenuOpen(false)}>
                                            <Button variant="primary" style={{ width: '100%' }}>Join Now</Button>
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <style jsx>{`
        .hover-opacity:hover {
          opacity: 1 !important;
          color: var(--saffron) !important;
        }
        .hover-opacity:hover {
          opacity: 1 !important;
          color: var(--saffron) !important;
        }
        @media (max-width: 1100px) {
          .desktop-links {
            display: none !important;
          }
          .mobile-only-header {
            display: flex !important;
          }
        }
      `}</style>
        </nav>
    );
}
