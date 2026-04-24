"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { formatImageUrl, DEFAULT_FALLBACK_IMAGE } from "@/lib/utils";

export default function CourseCard({ course }) {
    return (
        <motion.div
            whileHover={{ y: -10 }}
            transition={{ duration: 0.3 }}
            style={{
                backgroundColor: 'var(--card-bg)',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid var(--border)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.05)',
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
            }}
        >
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', backgroundColor: 'var(--card-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img
                    src={formatImageUrl(course.image_url)}
                    alt={course.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                        e.target.src = DEFAULT_FALLBACK_IMAGE;
                        e.target.style.opacity = "0.7";
                    }}
                />
                <div style={{
                    position: 'absolute',
                    top: '1rem',
                    left: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    color: 'var(--saffron)',
                    backdropBlur: '4px'
                }}>
                    {course.level}
                </div>
            </div>

            <div style={{ padding: '1.5rem', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem',
                    fontSize: '0.8rem',
                    color: 'var(--sandalwood)',
                    fontWeight: '600'
                }}>
                    <span>{course.category}</span>
                    <span>⭐ {course.rating}</span>
                </div>

                <h3 style={{
                    fontSize: '1.25rem',
                    marginBottom: '0.75rem',
                    lineHeight: '1.3',
                    fontFamily: 'var(--font-serif)',
                    color: 'var(--foreground)'
                }}>
                    {course.title}
                </h3>

                <p style={{
                    fontSize: '0.9rem',
                    color: 'var(--foreground)',
                    opacity: 0.7,
                    marginBottom: '1.5rem',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                }}>
                    by {course.teacher}
                </p>

                <div style={{
                    marginTop: 'auto',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '1rem',
                    borderTop: '1px solid var(--border)'
                }}>
                    <span style={{ fontWeight: '700', fontSize: '1.1rem', color: 'var(--maroon)' }}>
                        {course.price}
                    </span>
                    <Link
                        href={`/courses/${course.slug}`}
                        style={{
                            color: 'var(--saffron)',
                            fontWeight: '600',
                            fontSize: '0.9rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}
                    >
                        Learn More →
                    </Link>
                </div>
            </div>
        </motion.div>
    );
}
