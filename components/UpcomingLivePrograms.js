"use client";

import { motion } from "framer-motion";
import SectionHeading from "./SectionHeading";
import { Button } from "./Button";

export default function UpcomingLivePrograms() {
    const events = [
        {
            id: 1,
            title: "Global Mahasatsang: Purpose of Life",
            date: "Oct 15, 2025",
            time: "10:00 AM EST",
            guru: "Swami Vidyananda",
            image: "https://images.unsplash.com/photo-1544178170-c97216335f6a?auto=format&fit=crop&w=400&q=80",
        },
        {
            id: 2,
            title: "Meditation Intensive: 3-Day Retreat",
            date: "Nov 02, 2025",
            time: "06:00 AM EST",
            guru: "Acharya Devi",
            image: "https://images.unsplash.com/photo-1528715471579-d1bcf0ba5e83?auto=format&fit=crop&w=400&q=80",
        },
        {
            id: 3,
            title: "Ayurveda Workshop: Winter Wellness",
            date: "Nov 20, 2025",
            time: "02:00 PM EST",
            guru: "Dr. Ananya Sharma",
            image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc206e?auto=format&fit=crop&w=400&q=80",
        }
    ];

    return (
        <section className="section-padding spiritual-gradient">
            <div className="container">
                <SectionHeading
                    subtitle="Join us live"
                    title="Upcoming Spiritual Programs"
                />

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
                    gap: '2rem'
                }}>
                    {events.map((event) => (
                        <div
                            key={event.id}
                            style={{
                                display: 'flex',
                                backgroundColor: 'var(--card-bg)',
                                borderRadius: '20px',
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.05)'
                            }}
                        >
                            <div style={{ width: '120px', flexShrink: 0, backgroundColor: 'var(--background)' }}>
                                <img
                                    src={event.image}
                                    alt={event.title}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            </div>
                            <div style={{ padding: '1.5rem', flexGrow: 1 }}>
                                <div style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--saffron)',
                                    fontWeight: '700',
                                    marginBottom: '0.5rem',
                                    display: 'flex',
                                    justifyContent: 'space-between'
                                }}>
                                    <span>{event.date}</span>
                                    <span>{event.time}</span>
                                </div>
                                <h4 style={{
                                    fontSize: '1.1rem',
                                    marginBottom: '0.5rem',
                                    fontFamily: 'var(--font-serif)',
                                    color: 'var(--foreground)'
                                }}>
                                    {event.title}
                                </h4>
                                <p style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '1rem' }}>
                                    with {event.guru}
                                </p>
                                <button style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--sandalwood)',
                                    fontWeight: '700',
                                    fontSize: '0.8rem',
                                    cursor: 'pointer',
                                    padding: 0,
                                    textDecoration: 'underline'
                                }}>
                                    Reserve Spot
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
