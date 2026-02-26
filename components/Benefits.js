"use client";

import { motion } from "framer-motion";
import SectionHeading from "./SectionHeading";

export default function Benefits() {
    const benefits = [
        {
            title: "Authentic Wisdom",
            description: "Direct lineage-based teachings from authentic Vedic sources without dilution.",
            icon: "📜"
        },
        {
            title: "Vibrant Community",
            description: "Join thousands of like-minded seekers on a collective journey of growth.",
            icon: "🤝"
        },
        {
            title: "Flexible Learning",
            description: "Study at your own pace with self-paced courses or join live interactive sessions.",
            icon: "⏰"
        },
        {
            title: "Certification",
            description: "Receive accredited certificates of completion for your spiritual milestones.",
            icon: "🎓"
        },
        {
            title: "Global Mentorship",
            description: "Direct access to experienced Gurus and spiritual coaches around the world.",
            icon: "🌍"
        },
        {
            title: "Holistic Approach",
            description: "Integrated learning covering philosophy, meditation, yoga, and ayurveda.",
            icon: "☸️"
        }
    ];

    return (
        <section className="section-padding pattern-bg">
            <div className="container">
                <SectionHeading
                    subtitle="Why Krishna Chetana"
                    title="Elevate Your Learning Experience"
                />

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '2.5rem'
                }}>
                    {benefits.map((benefit, index) => (
                        <motion.div
                            key={benefit.title}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            viewport={{ once: true, margin: "-50px" }}
                            style={{
                                display: 'flex',
                                gap: '1.5rem',
                                backgroundColor: 'var(--card-bg)',
                                padding: '2rem',
                                borderRadius: '20px',
                                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)',
                                border: '1px solid var(--border)'
                            }}
                        >
                            <div style={{
                                fontSize: '2.5rem',
                                backgroundColor: 'rgba(212, 168, 67, 0.05)',
                                width: '64px',
                                height: '64px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '16px',
                                flexShrink: 0
                            }}>
                                {benefit.icon}
                            </div>

                            <div>
                                <h3 style={{
                                    fontSize: '1.2rem',
                                    marginBottom: '0.75rem',
                                    fontFamily: 'var(--font-serif)',
                                    color: 'var(--foreground)'
                                }}>
                                    {benefit.title}
                                </h3>
                                <p style={{
                                    fontSize: '0.95rem',
                                    color: 'var(--foreground)',
                                    opacity: 0.7,
                                    lineHeight: '1.6'
                                }}>
                                    {benefit.description}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
