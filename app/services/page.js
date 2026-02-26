"use client";

import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/Button";

export default function ServicesPage() {
    const services = [
        {
            title: "Vedic Yajna & Poojas",
            desc: "Perform sacred fire rituals for prosperity, health, and spiritual alignment.",
            icon: "🔥",
            price: "From $108",
            cta: "Book Ritual"
        },
        {
            title: "Spiritual Coaching",
            desc: "One-on-one sessions with senior gurus for personal guidance and life clarity.",
            icon: "🕉️",
            price: "From $50 / session",
            cta: "Schedule Call"
        },
        {
            title: "Retreats & Pilgrimages",
            desc: "Organized sacred journeys to the holy places of India and global retreats.",
            icon: "🏛️",
            price: "View Plans",
            cta: "Explore Journeys"
        }
    ];

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Direct Connection"
                    title="Spiritual Services"
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', marginBottom: '5rem' }}>
                    {services.map((service, i) => (
                        <div key={i} style={{
                            backgroundColor: 'var(--card-bg)',
                            borderRadius: '24px',
                            padding: '3rem 2rem',
                            textAlign: 'center',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
                        }}>
                            <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>{service.icon}</div>
                            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', marginBottom: '1rem', color: 'var(--foreground)' }}>
                                {service.title}
                            </h3>
                            <p style={{ fontSize: '1rem', opacity: 0.7, lineHeight: '1.6', marginBottom: '2rem', flexGrow: 1 }}>
                                {service.desc}
                            </p>
                            <div style={{ marginBottom: '2rem' }}>
                                <span style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--maroon)' }}>{service.price}</span>
                            </div>
                            <Button variant="primary" style={{ width: '100%' }}>{service.cta}</Button>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
