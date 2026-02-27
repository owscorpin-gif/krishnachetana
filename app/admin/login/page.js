"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/Button";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const { login, user, isAdmin } = useAuth();
    const router = useRouter();

    // If already an admin, go to dashboard
    useEffect(() => {
        if (user && isAdmin) {
            router.push("/admin/dashboard");
        }
    }, [user, isAdmin, router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            // Login with standard Supabase creds
            const { data } = await login(email, password, null);

            // Check if this user is actually an admin
            if (data?.user?.user_metadata?.is_admin !== true) {
                setError("Access Denied: Your account does not have Admin privileges. Please check Supabase metadata.");
            } else {
                router.push("/admin/dashboard");
            }
        } catch (err) {
            setError(err.message || "Invalid credentials. Please contact the core team.");
        } finally {
            setIsLoading(false);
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
                        Provide primary master credentials to proceed.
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
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.7 }}>Admin Email</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    backgroundColor: 'rgba(0,0,0,0.2)',
                                    color: 'white',
                                    outline: 'none'
                                }}
                                placeholder="admin@krishnachetana.in"
                                disabled={isLoading}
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
                                disabled={isLoading}
                            />
                        </div>

                        <Button type="submit" variant="primary" style={{ width: '100%', backgroundColor: 'var(--gold)', color: '#120D0A' }} disabled={isLoading}>
                            {isLoading ? "Authenticating..." : "Authorize & Enter"}
                        </Button>
                    </form>
                </motion.div>

                <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
                    Access restricted to core members with "is_admin" metadata.
                </p>
            </div>
        </main>
    );
}
