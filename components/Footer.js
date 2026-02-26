"use client";

import Link from "next/link";

export default function Footer() {
    const currentYear = new Date().getFullYear();

    const footerLinks = [
        {
            title: "Explore",
            links: [
                { name: "All Courses", href: "/courses" },
                { name: "Learning Paths", href: "/paths" },
                { name: "Guru Profiles", href: "/teachers" },
                { name: "Library", href: "/library" },
            ],
        },
        {
            title: "Services",
            links: [
                { name: "Book a Yajna", href: "/services" },
                { name: "Spiritual Coaching", href: "/services" },
                { name: "Retreat Plans", href: "/services" },
                { name: "Pilgrimage Guide", href: "/services" },
            ],
        },
        {
            title: "Community",
            links: [
                { name: "Satsang Live", href: "/community" },
                { name: "Spiritual Groups", href: "/community" },
                { name: "Discussion Forums", href: "/community" },
                { name: "Member Stories", href: "/community" },
            ],
        },
    ];

    return (
        <footer style={{ backgroundColor: '#1C1512', color: '#F5EFEB', padding: '80px 0 40px 0' }}>
            <div className="container">
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '3rem',
                    marginBottom: '60px'
                }}>
                    {/* Brand Section */}
                    <div style={{ maxWidth: '300px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <div style={{
                                width: '32px',
                                height: '32px',
                                background: 'linear-gradient(135deg, var(--saffron), var(--gold))',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontWeight: 'bold'
                            }}>
                                KC
                            </div>
                            <span style={{
                                fontFamily: 'var(--font-serif)',
                                fontSize: '1.3rem',
                                fontWeight: '700'
                            }}>
                                Krishna Chetana
                            </span>
                        </div>
                        <p style={{ opacity: 0.7, fontSize: '0.95rem', lineHeight: '1.7' }}>
                            Empowering your spiritual journey through Vedic wisdom, guided practices, and conscious living education.
                        </p>
                    </div>

                    {/* Links Sections */}
                    {footerLinks.map((section) => (
                        <div key={section.title}>
                            <h4 style={{ marginBottom: '1.5rem', fontSize: '1.1rem', color: 'var(--gold)' }}>
                                {section.title}
                            </h4>
                            <ul style={{ listStyle: 'none', padding: 0 }}>
                                {section.links.map((link) => (
                                    <li key={link.name} style={{ marginBottom: '0.75rem' }}>
                                        <Link
                                            href={link.href}
                                            style={{
                                                opacity: 0.7,
                                                fontSize: '0.9rem',
                                                transition: 'opacity 0.3s ease'
                                            }}
                                            className="footer-link"
                                        >
                                            {link.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom Bar */}
                <div style={{
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    paddingTop: '30px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '1rem',
                    textAlign: 'center'
                }}>
                    <p style={{ opacity: 0.5, fontSize: '0.85rem' }}>
                        &copy; {currentYear} Krishna Chetana Learning Platform. All rights reserved.
                    </p>
                    <div style={{ display: 'flex', gap: '2rem', opacity: 0.6, fontSize: '0.85rem' }}>
                        <Link href="/privacy">Privacy Policy</Link>
                        <Link href="/terms">Terms of Service</Link>
                        <Link href="/cookies">Cookie Policy</Link>
                    </div>
                </div>
            </div>

            <style jsx>{`
        .footer-link:hover {
          opacity: 1 !important;
          color: var(--saffron) !important;
        }
      `}</style>
        </footer>
    );
}
