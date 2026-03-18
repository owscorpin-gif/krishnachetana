"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthContext";
import { Turnstile } from "@marsidev/react-turnstile";
import { Button } from "@/components/Button";
import Link from "next/link";
import { motion } from "framer-motion";

export default function SignupPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [confirmationSent, setConfirmationSent] = useState(false);
    const [captchaToken, setCaptchaToken] = useState("");
    const { signup } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            const result = await signup(name, email, password, captchaToken);
            if (result?.error) {
                setError(result.error.message);
            } else if (result?.confirmationRequired) {
                setConfirmationSent(true);
            } else {
                router.push("/dashboard");
            }
        } catch (err) {
            setError(err.message || "Failed to create account. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    if (confirmationSent) {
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
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📬</div>
                        <h1 style={{ marginBottom: '1rem', color: 'var(--maroon)' }}>Check Your Inbox!</h1>
                        <p style={{ color: 'var(--sandalwood)', fontSize: '1rem', lineHeight: '1.7', marginBottom: '2rem' }}>
                            We&apos;ve sent a confirmation link to <strong>{email}</strong>. Please click it to activate your account and begin your spiritual journey.
                        </p>
                        <Link href="/login">
                            <Button variant="primary" style={{ width: '100%' }}>
                                Go to Sign In
                            </Button>
                        </Link>
                    </motion.div>
                </div>
            </main>
        );
    }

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
                    <h1 style={{ marginBottom: '1rem', color: 'var(--maroon)' }}>Create account</h1>
                    <p style={{ color: 'var(--sandalwood)', marginBottom: '2.5rem', fontSize: '0.95rem' }}>
                        Start your journey toward conscious living today.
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
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '600' }}>Full Name</label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: 'var(--background)',
                                    color: 'var(--foreground)'
                                }}
                                placeholder="Your Name"
                                disabled={isLoading}
                            />
                        </div>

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
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: '600' }}>Password</label>
                            <input
                                type="password"
                                required
                                minLength={6}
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
                                placeholder="Min. 6 characters"
                                disabled={isLoading}
                            />
                        </div>

                        <div style={{ marginBottom: '2rem' }}>
                            <Turnstile
                                siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY}
                                onSuccess={(token) => setCaptchaToken(token)}
                            />
                        </div>

                        <Button type="submit" variant="primary" style={{ width: '100%', marginBottom: '1.5rem' }} disabled={isLoading}>
                            {isLoading ? "Creating Account..." : "Sign Up"}
                        </Button>
                    </form>

                    <p style={{ fontSize: '0.9rem', color: 'var(--foreground)', opacity: 0.7 }}>
                        Already have an account? <Link href="/login" style={{ color: 'var(--saffron)', fontWeight: '600' }}>Sign In</Link>
                    </p>
                </motion.div>
            </div>
        </main>
    );
}
