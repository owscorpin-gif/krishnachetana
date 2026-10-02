"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/AuthContext";
import { publicApi } from "@/lib/publicApi";
import { userApi } from "@/lib/userApi";
import { useRouter } from "next/navigation";
import SectionHeading from "./SectionHeading";
import { testimonials as mockTestimonials } from "@/data/testimonials";

export default function Testimonials() {
    const { user, profile } = useAuth();
    const router = useRouter();

    const [dbTestimonials, setDbTestimonials] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Form fields state
    const [customRole, setCustomRole] = useState("");
    const [content, setContent] = useState("");
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [submitSuccess, setSubmitSuccess] = useState(false);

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

    const handleShareClick = () => {
        if (!user) {
            // Redirect to login with current page redirect parameter
            router.push("/login?redirect=/");
        } else {
            // Pre-fill fields if user is logged in
            setCustomRole(
                profile?.initiation_name 
                    ? "Disciple" 
                    : profile?.profession 
                    || "Spiritual Seeker"
            );
            setIsModalOpen(true);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitError(null);

        if (!content.trim()) {
            setSubmitError("Please write your story content.");
            setIsSubmitting(false);
            return;
        }

        const name = profile?.initiation_name || profile?.full_name || user.email?.split("@")[0] || "Seeker";
        const avatar = profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`;

        const testimonialData = {
            name,
            role: customRole.trim() || "Spiritual Seeker",
            content: content.trim(),
            avatar,
            rating,
            user_id: user.id
        };

        try {
            await userApi.submitTestimonial(testimonialData);
            setSubmitSuccess(true);
            setContent("");
            setRating(5);
            
            // Refresh list
            await fetchStories();
            
            setTimeout(() => {
                setIsModalOpen(false);
                setSubmitSuccess(false);
            }, 2000);
        } catch (err) {
            setSubmitError(err.message || "Failed to submit testimonial. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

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
                                </div>

                                <div>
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

                {/* Feed the Story CTA */}
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
                    <motion.button
                        whileHover={{ scale: 1.05, boxShadow: '0 8px 25px rgba(212, 168, 67, 0.25)' }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleShareClick}
                        style={{
                            padding: '1rem 2.5rem',
                            fontSize: '1.1rem',
                            fontWeight: '600',
                            backgroundColor: 'var(--maroon)',
                            color: 'white',
                            border: '1px solid var(--saffron)',
                            borderRadius: '16px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 15px rgba(128, 0, 32, 0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.8rem',
                            transition: 'all 0.3s ease'
                        }}
                    >
                        <span>🌸</span> Share Your Spiritual Journey
                    </motion.button>
                </div>
            </div>

            {/* Premium Modal Form */}
            <AnimatePresence>
                {isModalOpen && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                        backdropFilter: 'blur(10px)',
                        zIndex: 9999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1.5rem'
                    }}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 30 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 30 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            style={{
                                maxWidth: '550px',
                                width: '100%',
                                backgroundColor: 'var(--card-bg)',
                                border: '1px solid var(--border)',
                                borderRadius: '28px',
                                padding: '2.5rem',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '1.5rem'
                            }}
                        >
                            {/* Close Button */}
                            <button
                                onClick={() => setIsModalOpen(false)}
                                style={{
                                    position: 'absolute',
                                    top: '1.5rem',
                                    right: '1.5rem',
                                    background: 'none',
                                    border: 'none',
                                    fontSize: '1.5rem',
                                    cursor: 'pointer',
                                    color: 'var(--foreground)',
                                    opacity: 0.5,
                                    transition: 'opacity 0.2s'
                                }}
                                onMouseEnter={(e) => e.target.style.opacity = 1}
                                onMouseLeave={(e) => e.target.style.opacity = 0.5}
                            >
                                ✕
                            </button>

                            <div>
                                <span style={{
                                    fontSize: '0.8rem',
                                    fontWeight: '800',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.1rem',
                                    color: 'var(--saffron)'
                                }}>
                                    Satsang & Sharing
                                </span>
                                <h3 style={{
                                    fontFamily: 'var(--font-serif)',
                                    fontSize: '1.8rem',
                                    color: 'var(--maroon)',
                                    marginTop: '0.2rem'
                                }}>
                                    Feed Your Story
                                </h3>
                                <p style={{ fontSize: '0.9rem', opacity: 0.7, marginTop: '0.2rem' }}>
                                    Share how Krishna Chetana has illuminated your spiritual path.
                                </p>
                            </div>

                            {submitSuccess ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    style={{
                                        textAlign: 'center',
                                        padding: '3rem 1rem',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '1rem'
                                    }}
                                >
                                    <span style={{ fontSize: '4rem' }}>🙏</span>
                                    <h4 style={{ fontSize: '1.4rem', color: 'var(--maroon)', fontWeight: '700' }}>
                                        Dandavat Pranam!
                                    </h4>
                                    <p style={{ opacity: 0.8 }}>
                                        Your sacred story has been beautifully preserved and added to the community scroll.
                                    </p>
                                </motion.div>
                            ) : (
                                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                                    {/* Submitter Bio Preview */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        backgroundColor: 'rgba(212, 168, 67, 0.05)',
                                        padding: '1rem',
                                        borderRadius: '16px',
                                        border: '1px solid rgba(212, 168, 67, 0.1)'
                                    }}>
                                        <img
                                            src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.initiation_name || profile?.full_name || user.email}`}
                                            alt=""
                                            style={{ width: '50px', height: '50px', borderRadius: '50%', border: '2px solid var(--saffron)', objectFit: 'cover' }}
                                            referrerPolicy="no-referrer"
                                        />
                                        <div>
                                            <h5 style={{ fontWeight: '700', fontSize: '0.95rem' }}>
                                                {profile?.initiation_name || profile?.full_name || "Spiritual Seeker"}
                                            </h5>
                                            <p style={{ fontSize: '0.8rem', opacity: 0.6 }}>{user.email}</p>
                                        </div>
                                    </div>

                                    {/* Spiritual Role */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                        <label style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--maroon)' }}>
                                            Spiritual Subtitle / Role
                                        </label>
                                        <input
                                            type="text"
                                            value={customRole}
                                            onChange={(e) => setCustomRole(e.target.value)}
                                            placeholder="e.g. Gita Student, Bhakti Practitioner, Seeker"
                                            style={{
                                                padding: '0.9rem',
                                                borderRadius: '12px',
                                                border: '1px solid var(--border)',
                                                backgroundColor: 'var(--background)',
                                                color: 'var(--foreground)',
                                                fontSize: '0.95rem',
                                                outline: 'none'
                                            }}
                                            required
                                        />
                                    </div>

                                    {/* Star Rating Selection */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                        <label style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--maroon)' }}>
                                            Spiritual Experience Rating
                                        </label>
                                        <div style={{ display: 'flex', gap: '0.5rem', fontSize: '1.5rem', cursor: 'pointer' }}>
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <motion.span
                                                    key={star}
                                                    whileHover={{ scale: 1.2 }}
                                                    whileTap={{ scale: 0.9 }}
                                                    onMouseEnter={() => setHoverRating(star)}
                                                    onMouseLeave={() => setHoverRating(0)}
                                                    onClick={() => setRating(star)}
                                                    style={{
                                                        color: star <= (hoverRating || rating) ? 'var(--gold)' : 'var(--border)',
                                                        transition: 'color 0.1s ease'
                                                    }}
                                                >
                                                    ★
                                                </motion.span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Story Content */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                        <label style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--maroon)' }}>
                                            Your Story
                                        </label>
                                        <textarea
                                            value={content}
                                            onChange={(e) => setContent(e.target.value)}
                                            placeholder="Tell us how the courses, rituals, or teachings transformed your mind, heart, and daily life..."
                                            style={{
                                                padding: '0.9rem',
                                                borderRadius: '12px',
                                                border: '1px solid var(--border)',
                                                backgroundColor: 'var(--background)',
                                                color: 'var(--foreground)',
                                                fontSize: '0.95rem',
                                                minHeight: '120px',
                                                resize: 'vertical',
                                                outline: 'none',
                                                lineHeight: '1.5'
                                            }}
                                            required
                                        />
                                    </div>

                                    {submitError && (
                                        <p style={{ color: '#ef4444', fontSize: '0.85rem', fontWeight: '600' }}>
                                            ⚠ {submitError}
                                        </p>
                                    )}

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '0.5rem' }}>
                                        <button
                                            type="button"
                                            onClick={() => setIsModalOpen(false)}
                                            style={{
                                                padding: '0.8rem 1.5rem',
                                                borderRadius: '12px',
                                                border: '1px solid var(--border)',
                                                backgroundColor: 'transparent',
                                                color: 'var(--foreground)',
                                                cursor: 'pointer',
                                                fontWeight: '600',
                                                fontSize: '0.95rem'
                                            }}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            style={{
                                                padding: '0.8rem 2rem',
                                                borderRadius: '12px',
                                                border: 'none',
                                                backgroundColor: 'var(--maroon)',
                                                color: 'white',
                                                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                                                fontWeight: '600',
                                                fontSize: '0.95rem',
                                                boxShadow: '0 4px 12px rgba(128, 0, 32, 0.2)'
                                            }}
                                        >
                                            {isSubmitting ? "Preserving..." : "Preserve Story"}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <style jsx>{`
                .testimonial-scroll::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </section>
    );
}
