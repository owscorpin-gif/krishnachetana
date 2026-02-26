"use client";

import { useState } from "react";
import SectionHeading from "@/components/SectionHeading";

export default function LibraryPage() {
    const [activeTab, setActiveTab] = useState("Articles");

    const tabs = ["Articles", "Scriptures", "Audio", "Meditations"];

    const resources = [
        { title: "Understanding the Vedas", type: "Articles", duration: "10 min read", image: "https://images.unsplash.com/photo-1544178170-c97216335f6a?auto=format&fit=crop&w=400&q=80" },
        { title: "Srimad Bhagavatam - Canto 1", type: "Scriptures", duration: "PDF Download", image: "https://images.unsplash.com/photo-1545062990-4a95e8e4b787?auto=format&fit=crop&w=400&q=80" },
        { title: "The Power of Sound", type: "Audio", duration: "45 min", image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc206e?auto=format&fit=crop&w=400&q=80" },
        { title: "Morning Gratitude Meditation", type: "Meditations", duration: "15 min", image: "https://images.unsplash.com/photo-1528715471579-d1bcf0ba5e83?auto=format&fit=crop&w=400&q=80" },
        { title: "Daily Ayurvedic Rituals", type: "Articles", duration: "5 min read", image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc206e?auto=format&fit=crop&w=400&q=80" },
        { title: "Essential Upanishads", type: "Scriptures", duration: "E-book", image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=400&q=80" },
    ];

    const filteredResources = resources.filter(res => res.type === activeTab);

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Resource Center"
                    title="Sacred Wisdom Library"
                />

                {/* Tab Navigation */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '2rem',
                    borderBottom: '1px solid var(--border)',
                    marginBottom: '3rem'
                }}>
                    {tabs.map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            style={{
                                padding: '15px 10px',
                                background: 'none',
                                border: 'none',
                                borderBottom: activeTab === tab ? '3px solid var(--saffron)' : '3px solid transparent',
                                color: activeTab === tab ? 'var(--saffron)' : 'var(--foreground)',
                                fontWeight: '700',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                fontSize: '1rem'
                            }}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Resource Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '2rem',
                    marginBottom: '5rem'
                }}>
                    {filteredResources.map((res, i) => (
                        <div key={i} style={{
                            backgroundColor: 'var(--card-bg)',
                            borderRadius: '20px',
                            overflow: 'hidden',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            flexDirection: 'column'
                        }}>
                            <div style={{ height: '160px', backgroundColor: 'var(--background)' }}>
                                <img src={res.image} alt={res.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                            <div style={{ padding: '1.5rem', flexGrow: 1 }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--gold)', textTransform: 'uppercase' }}>
                                    {res.type}
                                </span>
                                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginTop: '0.5rem', marginBottom: '1rem' }}>
                                    {res.title}
                                </h3>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                                    <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>{res.duration}</span>
                                    <button style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--saffron)',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        fontSize: '0.9rem'
                                    }}>
                                        Access →
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
