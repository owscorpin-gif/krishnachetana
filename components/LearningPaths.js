"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import SectionHeading from "./SectionHeading";
import { paths as staticPaths } from "@/data/paths";
import { publicApi } from "@/lib/publicApi";

export default function LearningPaths() {
    const [paths, setPaths] = useState(staticPaths);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCourseCounts = async () => {
            try {
                const courses = await publicApi.getCourses();
                
                const updatedPaths = staticPaths.map(path => {
                    const count = courses.filter(course => course.level === path.level).length;
                    return { ...path, courses: count };
                });
                
                setPaths(updatedPaths);
            } catch (err) {
                console.error("Failed to fetch courses for paths:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchCourseCounts();
    }, []);

    return (
        <section className="section-padding">
            <div className="container">
                <SectionHeading
                    subtitle="Structured Study"
                    title="Guided Learning Paths"
                />

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '2rem'
                }}>
                    {paths.map((path, index) => (
                        <motion.div
                            key={path.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            viewport={{ once: true }}
                            style={{
                                padding: '2.5rem 2rem',
                                backgroundColor: 'var(--card-bg)',
                                borderRadius: '24px',
                                border: `1px solid ${path.color}22`,
                                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
                                textAlign: 'center',
                                position: 'relative',
                                overflow: 'hidden'
                            }}
                        >
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '4px',
                                backgroundColor: path.color
                            }} />

                            <div style={{
                                fontSize: '3.5rem',
                                marginBottom: '1.5rem',
                                filter: 'drop-shadow(0 0 10px rgba(212, 168, 67, 0.2))'
                            }}>
                                {path.icon}
                            </div>

                            <h3 style={{
                                fontFamily: 'var(--font-serif)',
                                fontSize: '1.5rem',
                                marginBottom: '0.5rem',
                                color: 'var(--foreground)'
                            }}>
                                {path.title}
                            </h3>

                            <span style={{
                                fontSize: '0.8rem',
                                fontWeight: '700',
                                color: path.color,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05rem',
                                display: 'block',
                                marginBottom: '1rem'
                            }}>
                                {path.level}
                            </span>

                            <p style={{
                                fontSize: '0.9rem',
                                color: 'var(--foreground)',
                                opacity: 0.7,
                                marginBottom: '1.5rem',
                                lineHeight: '1.6'
                            }}>
                                {path.description}
                            </p>

                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.5rem',
                                color: 'var(--sandalwood)',
                                fontSize: '0.85rem'
                            }}>
                                <strong>{path.courses} Courses</strong>
                                <span>•</span>
                                <span>Certificate</span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
