"use client";

import { motion } from "framer-motion";

export default function DashboardPage() {
    const myCourses = [
        { title: "Introduction to Vedic Philosophy", progress: 65, teacher: "Swami Vidyananda", nextLesson: "Lesson 4: The 4 Paths of Yoga" },
        { title: "The Art of Conscious Meditation", progress: 20, teacher: "Acharya Devi", nextLesson: "Lesson 2: Breath Awareness" }
    ];

    const milestones = [
        { title: "First Step", date: "Oct 01, 2025", desc: "Completed first lesson" },
        { title: "Seeker", date: "Oct 10, 2025", desc: "Finished 5 lessons" }
    ];

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh', backgroundColor: '#F9F7F5' }}>
            <div className="container">
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', marginBottom: '3rem' }}>
                    <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--saffron)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '2rem', fontWeight: 'bold' }}>
                        SD
                    </div>
                    <div>
                        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem' }}>Welcome back, Syama</h1>
                        <p style={{ opacity: 0.6 }}>Level 2 • 340 Spiritual Points</p>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '3rem' }}>
                    {/* Main Area */}
                    <div>
                        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', marginBottom: '1.5rem' }}>Active Journeys</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            {myCourses.map((course, i) => (
                                <div key={i} style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                        <h3 style={{ fontSize: '1.2rem', fontFamily: 'var(--font-serif)' }}>{course.title}</h3>
                                        <span style={{ color: 'var(--saffron)', fontWeight: '700' }}>{course.progress}%</span>
                                    </div>
                                    <div style={{ height: '8px', backgroundColor: '#EEE', borderRadius: '4px', marginBottom: '1.5rem', overflow: 'hidden' }}>
                                        <div style={{ width: `${course.progress}%`, height: '100%', backgroundColor: 'var(--saffron)' }} />
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <p style={{ fontSize: '0.9rem', opacity: 0.7 }}>Next: {course.nextLesson}</p>
                                        <button style={{ padding: '8px 20px', borderRadius: '20px', backgroundColor: 'var(--maroon)', color: 'white', border: 'none', cursor: 'pointer', fontWeight: '600' }}>
                                            Continue
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div>
                        <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)', marginBottom: '2rem' }}>
                            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', marginBottom: '1.5rem' }}>Milestones</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {milestones.map((ms, i) => (
                                    <div key={i} style={{ display: 'flex', gap: '1rem' }}>
                                        <div style={{ width: '40px', height: '40px', backgroundColor: 'var(--ivory)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            ✨
                                        </div>
                                        <div>
                                            <h4 style={{ fontSize: '0.95rem', fontWeight: '700' }}>{ms.title}</h4>
                                            <p style={{ fontSize: '0.85rem', opacity: 0.6 }}>{ms.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ backgroundColor: 'var(--teal)', padding: '2rem', borderRadius: '24px', color: 'white' }}>
                            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', marginBottom: '1rem' }}>Daily Wisdom</h3>
                            <p style={{ fontSize: '0.95rem', fontStyle: 'italic', opacity: 0.9, lineHeight: '1.6' }}>
                                "The mind is its own place, and in itself can make a heaven of hell, a hell of heaven."
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
