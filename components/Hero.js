"use client";

import { motion } from "framer-motion";
import { Button } from "./Button";
import { useRouter } from "next/navigation";

export default function Hero() {
    const router = useRouter();

    return (
        <section
            style={{
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                position: 'relative',
                overflow: 'hidden',
                background: '#120D0A', /* Deep background fallback */
            }}
        >
            {/* Background Overlay with Gradient */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundImage: 'linear-gradient(to right, rgba(18, 13, 10, 0.9) 0%, rgba(18, 13, 10, 0.4) 100%), url("https://images.unsplash.com/photo-1542332213-31f87348057f?auto=format&fit=crop&w=1920&q=80")',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                zIndex: 1
            }} />

            {/* Decorative Mandala (Subtle) */}
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 100, repeat: Infinity, ease: "linear" }}
                style={{
                    position: 'absolute',
                    right: '-10%',
                    top: '10%',
                    width: '600px',
                    height: '600px',
                    border: '1px solid rgba(212, 168, 67, 0.1)',
                    borderRadius: '50%',
                    zIndex: 0
                }}
            />

            <div className="container" style={{ position: 'relative', zIndex: 2 }}>
                <div style={{ maxWidth: '650px' }}>
                    <motion.span
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        style={{
                            color: 'var(--saffron)',
                            fontWeight: '600',
                            letterSpacing: '0.2rem',
                            textTransform: 'uppercase',
                            fontSize: '0.9rem',
                            display: 'block',
                            marginBottom: '1rem'
                        }}
                    >
                        Sacred Wisdom for the Modern Soul
                    </motion.span>

                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        style={{
                            color: 'white',
                            fontSize: '4.5rem',
                            lineHeight: '1.1',
                            marginBottom: '2rem',
                            fontFamily: 'var(--font-serif)'
                        }}
                    >
                        Journey Towards <span className="gradient-text">Conscious Living</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.4 }}
                        style={{
                            color: 'rgba(255, 255, 255, 0.8)',
                            fontSize: '1.2rem',
                            marginBottom: '3rem',
                            maxWidth: '500px'
                        }}
                    >
                        Access authentic Vedic teachings, guided practices, and certification programs from world-renowned spiritual leaders.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.6 }}
                        style={{ display: 'flex', gap: '1.5rem' }}
                    >
                        <Button variant="primary" onClick={() => router.push('/signup')}>Begin Your Journey</Button>
                        <Button variant="outline" onClick={() => router.push('/courses')}>Explore Courses</Button>
                    </motion.div>
                </div>
            </div>

            {/* Hero Features Overlay */}
            <div style={{
                position: 'absolute',
                bottom: '80px',
                left: '0',
                right: '0',
                display: 'flex',
                justifyContent: 'center',
                gap: '4rem',
                zIndex: 2,
                opacity: 0.7
            }} className="hero-stats">
                {[
                    { label: "Students", value: "10K+" },
                    { label: "Active Courses", value: "50+" },
                    { label: "Guru Experts", value: "15+" },
                    { label: "Success Rate", value: "98%" }
                ].map((stat) => (
                    <div key={stat.label} style={{ textAlign: 'center' }}>
                        <h4 style={{ color: 'var(--gold)', fontSize: '1.5rem', marginBottom: '0.2rem' }}>{stat.value}</h4>
                        <p style={{ color: 'white', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.1rem' }}>{stat.label}</p>
                    </div>
                ))}
            </div>

            <style jsx>{`
        @media (max-width: 768px) {
          h1 {
            font-size: 3rem !important;
          }
          .hero-stats {
            display: none !important;
          }
        }
      `}</style>
        </section>
    );
}
