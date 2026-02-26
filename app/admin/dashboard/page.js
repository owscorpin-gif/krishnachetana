"use client";

import { useAuth } from "@/components/AuthContext";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/Button";
import SectionHeading from "@/components/SectionHeading";

export default function AdminDashboardPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && (!user || user.role !== 'admin')) {
            router.push("/admin/login");
        }
    }, [user, isLoading, router]);

    if (isLoading || !user || user.role !== 'admin') {
        return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Authorizing...</div>;
    }

    const stats = [
        { label: "Total Students", value: "1,284", growth: "+12%", icon: "👥" },
        { label: "Active Courses", value: "48", growth: "+4", icon: "📚" },
        { label: "Total Revenue", value: "$12,450", growth: "+18%", icon: "💰" },
        { label: "Pending Rituals", value: "15", growth: "-2", icon: "☸️" }
    ];

    const recentActions = [
        { id: 1, type: "registration", user: "Rahul M.", time: "2 mins ago", detail: "New student joined 'Bhagavad Gita' course." },
        { id: 2, type: "payment", user: "Anjali S.", time: "15 mins ago", detail: "Payment received for 'Vedic Astrology' workshop." },
        { id: 3, type: "query", user: "Siddharth K.", time: "1 hour ago", detail: "New query regarding 'Teacher Training' program." }
    ];

    return (
        <main className="section-padding" style={{ minHeight: '100vh', paddingTop: '120px', backgroundColor: 'var(--background)' }}>
            <div className="container">
                <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem', color: 'var(--maroon)' }}>Admin Control Panel</h1>
                        <p style={{ color: 'var(--sandalwood)' }}>Monitoring the platform's spiritual growth.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <Button variant="outline">Export Data</Button>
                        <Button variant="primary">+ New Course</Button>
                    </div>
                </header>

                {/* Stats Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '1.5rem',
                    marginBottom: '3rem'
                }}>
                    {stats.map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            style={{
                                backgroundColor: 'var(--card-bg)',
                                padding: '1.5rem',
                                borderRadius: '20px',
                                border: '1px solid var(--border)',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.02)'
                            }}
                        >
                            <div style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>{stat.icon}</div>
                            <h3 style={{ fontSize: '1.8rem', color: 'var(--foreground)', marginBottom: '0.2rem' }}>{stat.value}</h3>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>{stat.label}</span>
                                <span style={{ fontSize: '0.8rem', color: stat.growth.startsWith('+') ? '#10b981' : '#f43f5e', fontWeight: '700' }}>
                                    {stat.growth}
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2.5rem' }}>
                    {/* Course Management Preview */}
                    <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '30px', border: '1px solid var(--border)' }}>
                        <SectionHeading title="Manage Courses" centered={false} />
                        <div style={{ marginTop: '2rem' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border)', opacity: 0.6, fontSize: '0.85rem' }}>
                                        <th style={{ padding: '1rem 0' }}>Course Name</th>
                                        <th>Enrollments</th>
                                        <th>Rating</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody style={{ fontSize: '0.9rem' }}>
                                    {[
                                        { name: "Bhagavad Gita Fundamentals", students: 450, rating: 4.9, status: "Active" },
                                        { name: "Art of Mindful Meditation", students: 320, rating: 4.8, status: "Active" },
                                        { name: "Vedic Astrology 101", students: 120, rating: 4.7, status: "Draft" }
                                    ].map((course, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                                            <td style={{ padding: '1.2rem 0', fontWeight: '600' }}>{course.name}</td>
                                            <td>{course.students}</td>
                                            <td>⭐ {course.rating}</td>
                                            <td>
                                                <span style={{
                                                    padding: '4px 10px',
                                                    borderRadius: '20px',
                                                    fontSize: '0.75rem',
                                                    backgroundColor: course.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                                                    color: course.status === 'Active' ? '#10b981' : 'inherit'
                                                }}>
                                                    {course.status}
                                                </span>
                                            </td>
                                            <td>
                                                <button style={{ background: 'none', border: 'none', color: 'var(--saffron)', cursor: 'pointer', marginRight: '10px' }}>Edit</button>
                                                <button style={{ background: 'none', border: 'none', color: '#f43f5e', cursor: 'pointer' }}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Notifications */}
                    <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '30px', border: '1px solid var(--border)' }}>
                        <SectionHeading title="Recent Activity" centered={false} />
                        <div style={{ marginTop: '2rem' }}>
                            {recentActions.map(action => (
                                <div key={action.id} style={{ marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                                        <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{action.user}</span>
                                        <span style={{ fontSize: '0.75rem', opacity: 0.5 }}>{action.time}</span>
                                    </div>
                                    <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>{action.detail}</p>
                                </div>
                            ))}
                            <Button variant="ghost" style={{ width: '100%' }}>View Activity Log</Button>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
