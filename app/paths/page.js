"use client";

import SectionHeading from "@/components/SectionHeading";
import { paths } from "@/data/paths";
import { motion } from "framer-motion";

export default function PathsPage() {
    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Curated Journey"
                    title="Learning Path Roadmap"
                />

                <div style={{ position: 'relative', maxWidth: '900px', margin: '0 auto 5rem auto' }}>
                    {/* Connecting Line */}
                    <div style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50px',
                        bottom: '50px',
                        width: '2px',
                        background: 'dashed 2px var(--border)',
                        borderLeft: '2px dashed var(--sandalwood)',
                        opacity: 0.3,
                        zIndex: 0,
                        transform: 'translateX(-50%)'
                    }} className="desktop-line" />

                    {paths.map((path, index) => (
                        <motion.div
                            key={path.id}
                            initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6 }}
                            viewport={{ once: true }}
                            style={{
                                display: 'flex',
                                flexDirection: index % 2 === 0 ? 'row' : 'row-reverse',
                                alignItems: 'center',
                                marginBottom: '4rem',
                                position: 'relative',
                                zIndex: 1
                            }}
                        >
                            {/* Content Card */}
                            <div style={{ width: '45%', textAlign: index % 2 === 0 ? 'right' : 'left' }}>
                                <div style={{
                                    backgroundColor: 'var(--card-bg)',
                                    padding: '2rem',
                                    borderRadius: '24px',
                                    border: `1px solid ${path.color}33`,
                                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.05)'
                                }}>
                                    <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: path.color, marginBottom: '0.5rem' }}>
                                        {path.title}
                                    </h3>
                                    <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', opacity: 0.6, display: 'block', marginBottom: '1rem' }}>
                                        {path.level}
                                    </span>
                                    <p style={{ fontSize: '0.95rem', opacity: 0.8, lineHeight: '1.6' }}>
                                        {path.description}
                                    </p>
                                </div>
                            </div>

                            {/* Icon Marker */}
                            <div style={{
                                width: '60px',
                                height: '60px',
                                backgroundColor: 'var(--ivory)',
                                border: `3px solid ${path.color}`,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.5rem',
                                zIndex: 2,
                                boxShadow: '0 0 20px rgba(0, 0, 0, 0.1)'
                            }}>
                                {path.icon}
                            </div>

                            {/* Spacer */}
                            <div style={{ width: '45%' }} />
                        </motion.div>
                    ))}
                </div>
            </div>

            <style jsx>{`
        @media (max-width: 768px) {
          .desktop-line {
            left: 30px !important;
          }
          main > div > div > div {
            flex-direction: row !important;
            margin-bottom: 3rem !important;
          }
          main > div > div > div > div:nth-child(1) {
            width: 100% !important;
            text-align: left !important;
            padding-left: 60px !important;
          }
          main > div > div > div > div:nth-child(2) {
            position: absolute !important;
            left: 0 !important;
          }
          main > div > div > div > div:nth-child(3) {
            display: none !important;
          }
        }
      `}</style>
        </main>
    );
}
