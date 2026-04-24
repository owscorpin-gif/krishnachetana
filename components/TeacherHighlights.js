"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import SectionHeading from "./SectionHeading";
import { publicApi } from "@/lib/publicApi";
import { Button } from "./Button";
import Link from "next/link";
import { formatImageUrl } from "@/lib/utils";

export default function TeacherHighlights() {
    const [teachers, setTeachers] = useState([]);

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
                console.error("Failed to load teachers:", err);
            }
        };
        fetchTeachersAndCourses();
    }, []);

    // Show first 3 teachers
    const highlightedTeachers = teachers.slice(0, 3);

    return (
        <section className="section-padding spiritual-gradient">
            <div className="container">
                <SectionHeading
                    subtitle="Meet the Gurus"
                    title="Guided by Wisdom Keepers"
                />

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '2.5rem',
                    marginBottom: '4rem'
                }}>
                    {highlightedTeachers.map((teacher, index) => (
                        <motion.div
                            key={teacher.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            viewport={{ once: true }}
                            style={{
                                backgroundColor: 'var(--card-bg)',
                                borderRadius: '30px',
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                textAlign: 'center',
                                padding: '2.5rem 1.5rem'
                            }}
                        >
                            <div style={{
                                width: '150px',
                                height: '150px',
                                margin: '0 auto 1.5rem auto',
                                borderRadius: '24px', // Standardized rounded look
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
                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                    referrerPolicy="no-referrer"
                                />
                            </div>

                            <h3 style={{
                                fontFamily: 'var(--font-serif)',
                                fontSize: '1.4rem',
                                marginBottom: '0.5rem',
                                color: 'var(--maroon)'
                            }}>
                                {teacher.name}
                            </h3>

                            <span style={{
                                display: 'block',
                                color: 'var(--sandalwood)',
                                fontWeight: '600',
                                fontSize: '0.85rem',
                                marginBottom: '1rem',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05rem'
                            }}>
                                {teacher.specialty}
                            </span>

                            <p style={{
                                fontSize: '0.9rem',
                                color: 'var(--foreground)',
                                opacity: 0.7,
                                marginBottom: '1.5rem',
                                lineHeight: '1.6'
                            }}>
                                {teacher.bio}
                            </p>

                            <div style={{
                                display: 'flex',
                                justifyContent: 'center',
                                gap: '1rem',
                                marginBottom: '1.5rem',
                                fontSize: '0.85rem',
                                color: 'var(--sandalwood)'
                            }}>
                                <span><strong>{teacher.course_count || 0}</strong> Courses</span>
                                <span>•</span>
                                <span>⭐⭐⭐⭐⭐</span>
                            </div>

                            <Link href={`/teachers/${teacher.slug}`}>
                                <Button variant="ghost" style={{ fontSize: '0.9rem' }}>View Profile →</Button>
                            </Link>
                        </motion.div>
                    ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <Link href="/teachers">
                        <Button variant="outline">Meet All Teachers</Button>
                    </Link>
                </div>
            </div>
        </section>
    );
}
