"use client";

import { useState, useEffect } from "react";
import SectionHeading from "@/components/SectionHeading";
import { publicApi } from "@/lib/publicApi";
import Link from "next/link";
import { formatImageUrl } from "@/lib/utils";

export default function LibraryPage() {
    const [activeTab, setActiveTab] = useState("Articles");
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);

    const tabs = ["Articles", "Scriptures", "Audio", "Meditations"];

    useEffect(() => {
        const fetchLibrary = async () => {
            try {
                const data = await publicApi.getLibraryItems();
                setResources(data);
            } catch (err) {
                console.error("Failed to fetch library items:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchLibrary();
    }, []);

    const filteredResources = resources.filter(res => res.category === activeTab);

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
                    {loading ? (
                        <p style={{ textAlign: 'center', width: '100%', gridColumn: '1 / -1' }}>Loading Wisdom...</p>
                    ) : filteredResources.length === 0 ? (
                        <p style={{ textAlign: 'center', width: '100%', gridColumn: '1 / -1', opacity: 0.6 }}>No resources found in this category.</p>
                    ) : filteredResources.map((res) => (
                        <div key={res.id} style={{
                            backgroundColor: 'var(--card-bg)',
                            borderRadius: '20px',
                            overflow: 'hidden',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            flexDirection: 'column'
                        }}>
                            <div style={{ height: '160px', backgroundColor: 'var(--background)' }}>
                                <img 
                                    src={formatImageUrl(res.image_url) || 'https://images.unsplash.com/photo-1544178170-c97216335f6a?auto=format&fit=crop&w=400&q=80'} 
                                    alt={res.title} 
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                    referrerPolicy="no-referrer"
                                />
                            </div>
                            <div style={{ padding: '1.5rem', flexGrow: 1 }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--gold)', textTransform: 'uppercase' }}>
                                    {res.category}
                                </span>
                                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginTop: '0.5rem', marginBottom: '1rem' }}>
                                    {res.title}
                                </h3>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                                    <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>{res.duration}</span>
                                    <Link href={res.content_url || '#'} target="_blank" style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--saffron)',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        fontSize: '0.9rem',
                                        textDecoration: 'none'
                                    }}>
                                        Access →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
