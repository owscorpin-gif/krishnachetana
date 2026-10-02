"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import SectionHeading from "./SectionHeading";
import { Button } from "./Button";
import { publicApi } from "@/lib/publicApi";
import Link from "next/link";
import { formatImageUrl } from "@/lib/utils";

export default function UpcomingLivePrograms() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUpcoming = async () => {
            try {
                const data = await publicApi.getUpcomingCourses();
                setEvents(data);
            } catch (err) {
                console.warn("Could not fetch upcoming programs from database:", err?.message || err);
            } finally {
                setLoading(false);
            }
        };
        fetchUpcoming();
    }, []);

    if (loading || events.length === 0) {
        return null; // Hide section completely if there are no upcoming live programs
    }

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
                                    src={formatImageUrl(event.image_url) || "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=400&q=80"}
                                    alt={event.title}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    referrerPolicy="no-referrer"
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
                                    <span>{new Date(event.start_date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                    <span>{new Date(event.start_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
                                    with {event.teacher || "Guest Speaker"}
                                </p>
                                <Link href={`/courses/${event.slug}`} style={{
                                    color: 'var(--sandalwood)',
                                    fontWeight: '700',
                                    fontSize: '0.8rem',
                                    textDecoration: 'underline'
                                }}>
                                    Reserve Spot
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
