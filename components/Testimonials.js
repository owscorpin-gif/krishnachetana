"use client";

import { motion } from "framer-motion";
import SectionHeading from "./SectionHeading";
import { testimonials } from "@/data/testimonials";

export default function Testimonials() {
    return (
        <section className="section-padding">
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
                    {testimonials.map((testimonial, index) => (
                        <motion.div
                            key={testimonial.id}
                            initial={{ opacity: 0, x: 50 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            viewport={{ once: true }}
                            style={{
                                minWidth: '350px',
                                backgroundColor: 'var(--card-bg)',
                                padding: '2.5rem',
                                borderRadius: '24px',
                                border: '1px solid var(--border)',
                                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.03)',
                                position: 'relative'
                            }}
                        >
                            <div style={{ fontSize: '3rem', color: 'var(--gold)', opacity: 0.2, position: 'absolute', top: '1rem', left: '1.5rem' }}>
                                &ldquo;
                            </div>

                            <p style={{
                                fontSize: '1rem',
                                color: 'var(--foreground)',
                                fontStyle: 'italic',
                                marginBottom: '2rem',
                                lineHeight: '1.7',
                                position: 'relative',
                                zIndex: 1
                            }}>
                                {testimonial.content}
                            </p>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{
                                    width: '60px',
                                    height: '60px',
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    border: '2px solid var(--ivory)',
                                    backgroundColor: 'var(--background)'
                                }}>
                                    <img
                                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${testimonial.name}`}
                                        alt={testimonial.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                </div>
                                <div>
                                    <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.1rem' }}>{testimonial.name}</h4>
                                    <p style={{ fontSize: '0.8rem', opacity: 0.6 }}>{testimonial.role}</p>
                                </div>
                            </div>

                            <div style={{ marginTop: '1.5rem', color: 'var(--gold)' }}>
                                {"★".repeat(testimonial.rating)}
                                {"☆".repeat(5 - testimonial.rating)}
                            </div>
                        </motion.div>
                    ))}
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
