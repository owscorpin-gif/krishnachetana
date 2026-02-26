"use client";

import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/Button";

export default function CommunityPage() {
    const groups = [
        { title: "Bhakti Yoga Collective", members: "2.4K", icon: "🌸" },
        { title: "Meditation Masters", members: "1.8K", icon: "🧘" },
        { title: "Vedic Study Group", members: "950", icon: "📜" },
        { title: "Daily Sadhana Support", members: "3.2K", icon: "✨" }
    ];

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Satsang & Connection"
                    title="Spiritual Community"
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '4rem', marginBottom: '5rem' }}>
                    {/* Forum Preview */}
                    <div>
                        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', marginBottom: '2rem' }}>Latest Discussions</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {[
                                "How to maintain consistency in morning Japa?",
                                "Interpreting Chapter 2, Verse 47 of the Gita",
                                "Best time for deep meditation in a busy city?",
                                "Sharing experiences from the last retreat"
                            ].map((topic, i) => (
                                <div key={i} style={{
                                    padding: '1.5rem',
                                    backgroundColor: 'var(--card-bg)',
                                    borderRadius: '16px',
                                    border: '1px solid var(--border)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer'
                                }}>
                                    <div>
                                        <h4 style={{ fontWeight: '700', fontSize: '1.1rem', marginBottom: '0.2rem' }}>{topic}</h4>
                                        <p style={{ fontSize: '0.85rem', opacity: 0.5 }}>By Seeker108 • 2 hours ago • 12 replies</p>
                                    </div>
                                    <span style={{ fontSize: '1.2rem' }}>💬</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Groups & Sidebar */}
                    <div>
                        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', marginBottom: '2rem' }}>Spiritual Groups</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '3rem' }}>
                            {groups.map((group, i) => (
                                <div key={i} style={{
                                    backgroundColor: 'var(--ivory)',
                                    padding: '1.5rem',
                                    borderRadius: '20px',
                                    textAlign: 'center',
                                    border: '1px solid var(--border)'
                                }}>
                                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{group.icon}</div>
                                    <h4 style={{ fontSize: '0.9rem', fontWeight: '700', marginBottom: '0.2rem' }}>{group.title}</h4>
                                    <p style={{ fontSize: '0.75rem', opacity: 0.6 }}>{group.members} members</p>
                                </div>
                            ))}
                        </div>

                        <div style={{
                            backgroundColor: 'var(--maroon)',
                            color: 'white',
                            padding: '2rem',
                            borderRadius: '24px',
                            textAlign: 'center'
                        }}>
                            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', marginBottom: '1rem' }}>Join the Tribe</h3>
                            <p style={{ fontSize: '0.9rem', opacity: 0.8, marginBottom: '1.5rem' }}>
                                Connect with seekers worldwide on Telegram & WhatsApp groups.
                            </p>
                            <Button variant="secondary" style={{ width: '100%' }}>Join WhatsApp</Button>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
