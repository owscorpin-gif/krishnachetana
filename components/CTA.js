"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "./Button";

export default function CTA() {
    return (
        <section className="section-padding" style={{ position: 'relative', overflow: 'hidden' }}>
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'var(--maroon)',
                    zIndex: 0
                }}
            />

            {/* Decorative Overlay */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundImage: 'radial-gradient(circle at 70% 30%, rgba(212, 168, 67, 0.15) 0%, transparent 60%)',
                    zIndex: 1
                }}
            />

            <div className="container" style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                    style={{ maxWidth: '800px', margin: '0 auto' }}
                >
                    <h2 style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '3rem',
                        color: 'white',
                        marginBottom: '1.5rem',
                        lineHeight: '1.2'
                    }}>
                        Begin Your Spiritual Journey Today
                    </h2>
                    <p style={{
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: '1.2rem',
                        marginBottom: '3rem',
                        lineHeight: '1.7'
                    }}>
                        Join our global community of conscious learners and access authentic Vedic wisdom that transforms mind, body, and spirit.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                        <Link href="/signup">
                            <Button variant="primary">Create Free Account</Button>
                        </Link>
                        <Link href="/community">
                            <Button variant="outline" style={{ border: '2px solid white', color: 'white' }}>Support the Mission</Button>
                        </Link>
                    </div>

                    <p style={{ marginTop: '3rem', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: '600' }}>
                        Available for a limited time: Get 20% off your first certification program with code <span style={{ textDecoration: 'underline' }}>WISDOM20</span>
                    </p>
                </motion.div>
            </div>

            <style jsx>{`
        @media (max-width: 768px) {
          h2 {
            font-size: 2.2rem !important;
          }
        }
      `}</style>
        </section>
    );
}
