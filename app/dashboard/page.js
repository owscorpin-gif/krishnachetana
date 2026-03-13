"use client";

import { motion } from "framer-motion";
import { useAuth } from "@/components/AuthContext";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import SectionHeading from "@/components/SectionHeading"; // Assuming this component exists
import { Button } from "@/components/Button";

export default function DashboardPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && !user) {
            router.push("/login?redirect=/dashboard");
        }
    }, [user, isLoading, router]);

    if (isLoading || !user) {
        return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading your journey...</div>;
    }

    const enrolledCourses = [
        { id: 1, title: "Bhagavad Gita Fundamentals", progress: 65, lastAccessed: "2 days ago", image: "https://images.unsplash.com/photo-1545062990-4a95e8e4b787?auto=format&fit=crop&w=400&q=80" },
        { id: 2, title: "Art of Mindful Meditation", progress: 30, lastAccessed: "Yesterday", image: "https://images.unsplash.com/photo-1528715471579-d1bcf0ba5e83?auto=format&fit=crop&w=400&q=80" }
    ];

    const milestones = [
        { id: 1, title: "7 Day Meditation Streak", date: "Oct 12, 2025", icon: "🧘" },
        { id: 2, title: "First Course Completed", date: "Sep 28, 2025", icon: "🎓" }
    ];

    return (
        <main className="section-padding spiritual-gradient" style={{ minHeight: '100vh', paddingTop: '120px' }}>
            <div className="container">
                <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', color: 'var(--maroon)', marginBottom: '0.5rem' }}>
                            Namaste, {user.user_metadata?.full_name?.split(' ')[0] || user.email?.split('@')[0] || "Seeker"}
                        </h1>
                        <p style={{ color: 'var(--sandalwood)', fontSize: '1.1rem' }}>Welcome back to your spiritual sanctuary.</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--sandalwood)', fontWeight: '600', textTransform: 'uppercase' }}>Daily Inspiration</span>
                        <p style={{ fontSize: '1rem', fontStyle: 'italic', maxWidth: '300px' }}>&quot;The soul is never born nor dies at any time.&quot;</p>
                    </div>
                </header>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2.5rem' }}>
                    {/* Left Column: Progress */}
                    <div>
                        <SectionHeading title="Your Active Journeys" centered={false} />
                        <div style={{ display: 'grid', gap: '1.5rem', marginTop: '2rem' }}>
                            {enrolledCourses.map(course => (
                                <motion.div
                                    key={course.id}
                                    whileHover={{ x: 10 }}
                                    style={{
                                        backgroundColor: 'var(--card-bg)',
                                        padding: '1.5rem',
                                        borderRadius: '20px',
                                        display: 'flex',
                                        gap: '1.5rem',
                                        border: '1px solid var(--border)',
                                        alignItems: 'center'
                                    }}
                                >
                                    <img src={course.image} alt="" style={{ width: '100px', height: '100px', borderRadius: '12px', objectFit: 'cover' }} />
                                    <div style={{ flexGrow: 1 }}>
                                        <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{course.title}</h3>
                                        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--background)', borderRadius: '4px', marginBottom: '0.5rem' }}>
                                            <div style={{ width: `${course.progress}%`, height: '100%', backgroundColor: 'var(--saffron)', borderRadius: '4px' }} />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', opacity: 0.7 }}>
                                            <span>{course.progress}% Completed</span>
                                            <span>Last accessed {course.lastAccessed}</span>
                                        </div>
                                    </div>
                                    <Button variant="outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>Continue</Button>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* Right Column: Milestones & Stats */}
                    <div>
                        <SectionHeading title="Sacred Milestones" centered={false} />
                        <div style={{
                            backgroundColor: 'var(--card-bg)',
                            padding: '2rem',
                            borderRadius: '20px',
                            border: '1px solid var(--border)',
                            marginTop: '2rem'
                        }}>
                            {milestones.map(milestone => (
                                <div key={milestone.id} style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                                    <div style={{ fontSize: '1.5rem', width: '45px', height: '45px', backgroundColor: 'var(--background)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {milestone.icon}
                                    </div>
                                    <div>
                                        <h4 style={{ fontSize: '1rem' }}>{milestone.title}</h4>
                                        <p style={{ fontSize: '0.8rem', opacity: 0.6 }}>Unlocked on {milestone.date}</p>
                                    </div>
                                </div>
                            ))}
                            <Button variant="ghost" style={{ width: '100%', marginTop: '1rem' }}>View All Badges</Button>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
