"use client";

import { useState, useEffect } from "react";
import SectionHeading from "@/components/SectionHeading";
import { publicApi } from "@/lib/publicApi";
import { Button } from "@/components/Button";
import Link from "next/link";
import { motion } from "framer-motion";
import { formatImageUrl, DEFAULT_FALLBACK_IMAGE } from "@/lib/utils";

export default function TeachersPage() {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTeachersAndCourses = async () => {
            try {
                const data = await publicApi.getTeachers();
                const courses = await publicApi.getCourses();
                
                const teachersWithCounts = data.map(teacher => {
                    const count = courses.filter(c => c.teacher === teacher.name).length;
                    return { ...teacher, course_count: count };
                });
                
                setTeachers(teachersWithCounts);
            } catch (err) {
                console.error("Failed to load teachers details:", err.message, err.code, err.details, err.hint, err);
            } finally {
                setLoading(false);
            }
        };
        fetchTeachersAndCourses();
    }, []);

    if (loading) {
        return (
            <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p>Summoning Wisdom Keepers...</p>
            </main>
        );
    }

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Our Lineage"
                    title="Guided by Wisdom Keepers"
                />

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '3rem',
                    marginBottom: '5rem'
                }}>
                    {teachers.map((teacher, index) => (
                        <motion.div
                            key={teacher.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            style={{
                                backgroundColor: 'var(--card-bg)',
                                borderRadius: '30px',
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                textAlign: 'center',
                                padding: '2.5rem 1.5rem',
                                display: 'flex',
                                flexDirection: 'column'
                            }}
                        >
                            <div style={{
                                width: '180px',
                                height: '180px',
                                margin: '0 auto 1.5rem auto',
                                borderRadius: '30px', // Match the profile page's rounded square look
                                overflow: 'hidden',
                                backgroundColor: 'var(--card-bg)',
                                boxShadow: '0 10px 25px rgba(212, 168, 67, 0.15)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <img
                                    src={formatImageUrl(teacher.image)}
                                    alt={teacher.name}
                                    referrerPolicy="no-referrer"
                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                    onError={(e) => {
                                        e.target.src = DEFAULT_FALLBACK_IMAGE;
                                        e.target.style.opacity = "0.7";
                                    }}
                                />
                            </div>

                            <h3 style={{
                                fontFamily: 'var(--font-serif)',
                                fontSize: '1.6rem',
                                marginBottom: '0.5rem',
                                color: 'var(--maroon)'
                            }}>
                                {teacher.name}
                            </h3>

                            <span style={{
                                display: 'block',
                                color: 'var(--sandalwood)',
                                fontWeight: '600',
                                fontSize: '0.9rem',
                                marginBottom: '1rem',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05rem'
                            }}>
                                {teacher.specialty}
                            </span>

                            <p style={{
                                fontSize: '1rem',
                                color: 'var(--foreground)',
                                opacity: 0.7,
                                marginBottom: '2rem',
                                lineHeight: '1.6',
                                flexGrow: 1
                            }}>
                                {teacher.bio}
                            </p>

                            <div style={{
                                display: 'flex',
                                justifyContent: 'center',
                                gap: '1rem',
                                marginBottom: '2rem',
                                fontSize: '0.9rem',
                                color: 'var(--sandalwood)'
                            }}>
                                <span><strong>{teacher.course_count || 0}</strong> Courses</span>
                                <span>•</span>
                                <span>⭐ 5.0 Rating</span>
                            </div>

                            <Link href={`/teachers/${teacher.slug}`}>
                                <Button variant="outline" style={{ width: '100%' }}>View Full Profile</Button>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </div>
        </main>
    );
}
