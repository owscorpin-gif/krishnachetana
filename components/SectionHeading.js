"use client";

export default function SectionHeading({ title, subtitle, centered = true, style = {} }) {
    return (
        <div style={{
            textAlign: centered ? 'center' : 'left',
            marginBottom: '2.5rem',
            maxWidth: centered ? '700px' : '100%',
            margin: centered ? '0 auto 2.5rem auto' : '0 0 2rem 0',
            ...style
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
