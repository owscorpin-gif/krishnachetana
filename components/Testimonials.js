"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { publicApi } from "@/lib/publicApi";
import SectionHeading from "./SectionHeading";
import { testimonials as mockTestimonials } from "@/data/testimonials";

export default function Testimonials() {
    const [dbTestimonials, setDbTestimonials] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch testimonials on mount
    const fetchStories = async () => {
        setIsLoading(true);
        try {
            const data = await publicApi.getTestimonials();
            setDbTestimonials(data || []);
        } catch (err) {
            console.warn("Could not load community stories from database:", err?.message || err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchStories();
    }, []);

    // Combine database testimonials with mock testimonials (prepended database stories)
    const allTestimonials = [...dbTestimonials, ...mockTestimonials];

    return (
        <section className="section-padding" style={{ position: 'relative', overflow: 'hidden' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Community Stories"
                    title="Voices of Transformation"
                />

                <div style={{
                    display: 'flex',
                    overflowX: 'auto',
                    gap: '2rem',
                    padding: '1rem 0 3rem 0',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none'
                }} className="testimonial-scroll">
                    {isLoading && dbTestimonials.length === 0 ? (
                        <div style={{ display: 'flex', minWidth: '100%', justifyContent: 'center', padding: '3rem 0' }}>
                            <p style={{ color: 'var(--saffron)', fontSize: '1.1rem' }}>Invoking sacred stories...</p>
                        </div>
                    ) : (
                        allTestimonials.map((testimonial, index) => (
                            <motion.div
                                key={testimonial.id || `mock-${index}`}
                                initial={{ opacity: 0, x: 50 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.5, delay: Math.min(index * 0.1, 0.5) }}
                                viewport={{ once: true }}
                                style={{
                                    minWidth: '350px',
                                    backgroundColor: 'var(--card-bg)',
                                    padding: '2.5rem',
                                    borderRadius: '24px',
                                    border: '1px solid var(--border)',
                                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.03)',
                                    position: 'relative',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between'
                                }}
                            >
                                <div>
                                    <div style={{ fontSize: '3rem', color: 'var(--gold)', opacity: 0.2, position: 'absolute', top: '1rem', left: '1.5rem' }}>
                                        “
                                    </div>
                                    <p style={{
                                        fontSize: '1rem',
                                        lineHeight: '1.8',
                                        color: 'var(--foreground)',
                                        opacity: 0.9,
                                        marginTop: '1.5rem',
                                        position: 'relative',
                                        zIndex: 1,
                                        fontStyle: 'italic'
                                    }}>
                                        &ldquo;{testimonial.content}&rdquo;
                                    </p>
                                </div>

                                <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <div style={{
                                            width: '50px',
                                            height: '50px',
                                            borderRadius: '50%',
                                            overflow: 'hidden',
                                            border: '2px solid var(--saffron)'
                                        }}>
                                            <img
                                                src={testimonial.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${testimonial.name}`}
                                                alt={testimonial.name}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                referrerPolicy="no-referrer"
                                            />
                                        </div>
                                        <div>
                                            <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.1rem' }}>{testimonial.name}</h4>
                                            <p style={{ fontSize: '0.8rem', opacity: 0.6 }}>{testimonial.role}</p>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: '1.2rem', color: 'var(--gold)', letterSpacing: '2px', fontSize: '1rem' }}>
                                        {"★".repeat(testimonial.rating)}
                                        {"☆".repeat(5 - testimonial.rating)}
                                    </div>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>

            <style jsx>{`
                .testimonial-scroll::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </section>
    );
}
