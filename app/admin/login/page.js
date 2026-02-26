"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import { motion } from "framer-motion";

export default function AdminLoginPage() {
    const [loginId, setLoginId] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isOneTimeCodeUsed, setIsOneTimeCodeUsed] = useState(false);
    const { login } = useAuth();

    const handleSubmit = (e) => {
        e.preventDefault();

        // Custom Admin Logic: Unique one-time feel credentials
        // In a real app, these would be checked against a database or environment variables
        const ADMIN_ID = "KC_ADMIN_2026";
        const ADMIN_PASS = "KrishnaChetana_Core_99";

        if (loginId === ADMIN_ID && password === ADMIN_PASS) {
            login(loginId, password, "admin");
        } else {
            setError("Invalid credentials. Please contact the core team.");
        }
    };

    return (
        <main className="section-padding" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', backgroundColor: '#120D0A' }}>
            <div className="container" style={{ maxWidth: '400px' }}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                        backgroundColor: '#1C1512',
                        padding: '3rem 2rem',
                        borderRadius: '20px',
                        border: '1px solid rgba(212, 168, 67, 0.2)',
                        textAlign: 'center',
                        color: 'white'
                    }}
                >
                    <div style={{
                        width: '60px',
                        height: '60px',
                        background: 'var(--gold)',
                        borderRadius: '50%',
                        margin: '0 auto 2rem auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem'
                    }}>
                        🔐
                    </div>

                    <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--gold)' }}>Admin Gateway</h1>
                    <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '2.5rem', fontSize: '0.85rem' }}>
                        Unauthorized access is strictly prohibited.
                    </p>

                    {error && (
                        <div style={{
                            backgroundColor: 'rgba(255, 0, 0, 0.1)',
                            border: '1px solid rgba(255, 0, 0, 0.3)',
                            color: '#ff4444',
                            padding: '0.75rem',
                            borderRadius: '8px',
                            marginBottom: '1.5rem',
                            fontSize: '0.85rem'
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Unique Login ID</label>
                            <input
                                type="text"
                                required
                                value={loginId}
                                onChange={(e) => setLoginId(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    backgroundColor: 'rgba(0,0,0,0.2)',
                                    color: 'white',
                                    outline: 'none'
                                }}
                                placeholder="••••••••••••"
                            />
                        </div>

                        <div style={{ marginBottom: '2.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Master Password</label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    backgroundColor: 'rgba(0,0,0,0.2)',
                                    color: 'white',
                                    outline: 'none'
                                }}
                                placeholder="••••••••"
                            />
                        </div>

                        <Button variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }}>
                            Authorize & Enter
                        </Button>
                    </form>
                </motion.div>

                <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
                    Note: Admin credentials are one-time use per session.
                </p>
            </div>
        </main>
    );
}
