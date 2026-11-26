"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import Link from "next/link";
import { motion } from "framer-motion";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const { login, user, isAdmin, isLoading: authLoading } = useAuth();
    const router = useRouter();

    // If user is already authenticated, redirect them directly to their respective dashboard
    useEffect(() => {
        const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const isSignedOut = params?.get('signed_out') === 'true';

        // Do not auto-redirect if user has just signed out
        if (isSignedOut) {
            return;
        }

        if (!authLoading && user) {
            const redirectParam = params?.get('redirect');
            if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
                router.push(redirectParam);
            } else if (isAdmin) {
                router.push("/admin/dashboard");
            } else {
                router.push("/dashboard");
            }
        }
    }, [user, isAdmin, authLoading, router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            const { data, error } = await login(email, password);
            if (error) {
                setError(error.message);
                setIsLoading(false);
                return;
            }

            // Role Check: Admin goes directly to Admin Dashboard; User goes directly to User Dashboard
            const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
            
            const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
            const redirectParam = params?.get('redirect');

            if (profile?.role === 'admin' || profile?.role === 'super_admin') {
                if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
                    router.push(redirectParam);
                } else {
                    router.push("/admin/dashboard");
                }
            } else {
                if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//') && !redirectParam.startsWith('/admin')) {
                    router.push(redirectParam);
                } else {
                    router.push("/dashboard");
                }
            }
        } catch (err) {
            setError(err.message || "Failed to sign in. Please check your credentials.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="section-padding spiritual-gradient" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', paddingTop: 'calc(var(--nav-height) + 2rem)' }}>
            <div className="container" style={{ maxWidth: '450px' }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                        backgroundColor: 'var(--card-bg)',
                        padding: '3rem 2.5rem',
                        borderRadius: '30px',
                        boxShadow: '0 20px 50px rgba(0,0,0,0.05)',
                        border: '1px solid var(--border)',
                        textAlign: 'center'
                    }}
                >
                    <h1 style={{ marginBottom: '1rem', color: 'var(--maroon)' }}>Sign In</h1>

                    <p style={{ color: 'var(--sandalwood)', marginBottom: '2.5rem', fontSize: '0.95rem' }}>
                        Welcome back to your spiritual journey.
                    </p>

                    {error && (
                        <div style={{
                            backgroundColor: '#FCE8E6',
                            color: '#D93025',
                            padding: '1rem',
                            borderRadius: '12px',
                            marginBottom: '1.5rem',
                            fontSize: '0.85rem',
                            textAlign: 'left',
                            border: '1px solid #FAD2CF'
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '600' }}>Email Address</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: 'var(--background)',
                                    color: 'var(--foreground)'
                                }}
                                placeholder="name@example.com"
                                disabled={isLoading}
                            />
                        </div>

                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                <label style={{ fontSize: '0.9rem', fontWeight: '600' }}>Password</label>
                                <Link href="/forgot-password" style={{ fontSize: '0.85rem', color: 'var(--saffron)' }}>Forgot Password?</Link>
                            </div>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: 'var(--background)',
                                    color: 'var(--foreground)'
                                }}
                                placeholder="••••••••"
                                disabled={isLoading}
                            />
                        </div>

                        {/* Turnstile verification */}

                        <Button type="submit" variant="primary" style={{ width: '100%', marginBottom: '1.5rem' }} disabled={isLoading}>
                            {isLoading ? "Signing In..." : "Sign In"}
                        </Button>
                    </form>

                    <p style={{ fontSize: '0.9rem', color: 'var(--foreground)', opacity: 0.7 }}>
                        Don&apos;t have an account? <Link href="/signup" style={{ color: 'var(--saffron)', fontWeight: '600' }}>Sign Up</Link>
                    </p>
                </motion.div>

                <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                    <Link href="/admin/login" style={{ fontSize: '0.85rem', color: 'var(--sandalwood)', opacity: 0.6 }}>
                        Admin Portal Login
                    </Link>
                </div>
            </div>
        </main>
    );
}
