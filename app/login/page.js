"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import Link from "next/link";
import { motion } from "framer-motion";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const { login } = useAuth();

    const handleSubmit = (e) => {
        e.preventDefault();
        login(email, password);
    };

    return (
        <main className="section-padding spiritual-gradient" style={{ minHeight: '90vh', display: 'flex', alignItems: 'center' }}>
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
                            />
                        </div>

                        <div style={{ marginBottom: '2rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                <label style={{ fontSize: '0.9rem', fontWeight: '600' }}>Password</label>
                                <Link href="#" style={{ fontSize: '0.85rem', color: 'var(--saffron)' }}>Forgot Password?</Link>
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
                            />
                        </div>

                        <Button variant="primary" style={{ width: '100%', marginBottom: '1.5rem' }}>
                            Sign In
                        </Button>
                    </form>

                    <p style={{ fontSize: '0.9rem', color: 'var(--foreground)', opacity: 0.7 }}>
                        Don't have an account? <Link href="/signup" style={{ color: 'var(--saffron)', fontWeight: '600' }}>Sign Up</Link>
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
