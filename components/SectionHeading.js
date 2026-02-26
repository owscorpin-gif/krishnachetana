"use client";

export default function SectionHeading({ title, subtitle, centered = true }) {
    return (
        <div style={{
            textAlign: centered ? 'center' : 'left',
            marginBottom: '3rem',
            maxWidth: centered ? '700px' : '100%',
            margin: centered ? '0 auto 3rem auto' : '0 0 3rem 0'
        }}>
            <span style={{
                color: 'var(--saffron)',
                fontWeight: '600',
                fontSize: '0.9rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: '0.5rem'
            }}>
                {subtitle}
            </span>
            <h2 style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '2.5rem',
                marginBottom: '1rem',
                color: 'var(--foreground)'
            }}>
                {title}
            </h2>
            <div style={{
                width: '60px',
                height: '4px',
                background: 'linear-gradient(to right, var(--saffron), var(--gold))',
                margin: centered ? '0 auto' : '0',
                borderRadius: '2px'
            }} />
        </div>
    );
}
