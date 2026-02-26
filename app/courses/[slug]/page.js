"use client";

import { use } from "react";
import { courses } from "@/data/courses";
import { Button } from "@/components/Button";
import Link from "next/link";

export default function CourseDetail({ params }) {
    const resolvedParams = use(params);
    const course = courses.find((c) => c.slug === resolvedParams.slug);

    if (!course) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2>Course not found</h2>
                <Link href="/courses">Back to courses</Link>
            </div>
        );
    }

    return (
        <main style={{ paddingTop: 'var(--nav-height)' }}>
            {/* Hero Section */}
            <section style={{
                backgroundColor: 'var(--maroon)',
                color: 'white',
                padding: '80px 0',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div className="container">
                    <div style={{ maxWidth: '800px' }}>
                        <span style={{
                            color: 'var(--gold)',
                            fontWeight: '700',
                            textTransform: 'uppercase',
                            fontSize: '0.8rem',
                            letterSpacing: '0.1em'
                        }}>
                            {course.category} • {course.level}
                        </span>
                        <h1 style={{
                            fontFamily: 'var(--font-serif)',
                            fontSize: '3.5rem',
                            marginTop: '1rem',
                            marginBottom: '1.5rem'
                        }}>
                            {course.title}
                        </h1>
                        <div style={{ display: 'flex', gap: '2rem', fontSize: '1rem', opacity: 0.9 }}>
                            <span>Teacher: <strong>{course.teacher}</strong></span>
                            <span>Duration: <strong>{course.duration}</strong></span>
                            <span>Rating: <strong>⭐ {course.rating}</strong></span>
                        </div>
                    </div>
                </div>
            </section>

            <div className="container" style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '4rem', marginTop: '-60px' }}>
                {/* Main Content */}
                <div style={{ paddingTop: '100px', paddingBottom: '100px' }}>
                    <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '1.5rem' }}>About this course</h2>
                    <p style={{ fontSize: '1.1rem', lineHeight: '1.8', opacity: 0.8, marginBottom: '2rem' }}>
                        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Satius est vitae, inquit, bona praeterita non effluere sapienti, mala meminisse non oportere. Quae quo sunt excelsiores, eo dant clariora indicia naturae. Duo Reges: constructio interrete.
                    </p>
                    <p style={{ fontSize: '1.1rem', lineHeight: '1.8', opacity: 0.8, marginBottom: '3rem' }}>
                        An vero, inquit, quisquam potest probare, quod perceptfum, quod. Quid ergo attinet dicere: Ad haec addere vultis. Quamquam non negatis nos velle ex noster.
                    </p>

                    <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '1.5rem' }}>Curriculum</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {[
                            "Fundamentals of the Sacred Text",
                            "Core Philosophical Pillars",
                            "Mindset and Conscious Presence",
                            "Guided Practical Sessions",
                            "Advanced Interpretations",
                            "Final Assessment & Certification"
                        ].map((lesson, i) => (
                            <div key={i} style={{
                                padding: '1.5rem',
                                backgroundColor: 'var(--card-bg)',
                                border: '1px solid var(--border)',
                                borderRadius: '12px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <span style={{ fontWeight: '600' }}>Lesson {i + 1}: {lesson}</span>
                                <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>Video • 15 mins</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sidebar */}
                <div style={{ position: 'sticky', top: '100px', height: 'fit-content' }}>
                    <div style={{
                        backgroundColor: 'var(--card-bg)',
                        borderRadius: '24px',
                        padding: '2rem',
                        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.1)',
                        border: '1px solid var(--border)',
                        textAlign: 'center'
                    }}>
                        <div style={{
                            width: '100%',
                            height: '200px',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            marginBottom: '1.5rem',
                            backgroundColor: 'var(--background)'
                        }}>
                            <img src={course.image} alt={course.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>

                        <h3 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1.5rem' }}>
                            {course.price}
                        </h3>

                        <Button variant="primary" style={{ width: '100%', marginBottom: '1rem' }}>
                            Enroll Now
                        </Button>

                        <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '2rem' }}>
                            30-Day Money-Back Guarantee
                        </p>

                        <ul style={{ textAlign: 'left', listStyle: 'none', padding: 0, fontSize: '0.9rem', opacity: 0.8 }}>
                            <li style={{ marginBottom: '0.75rem' }}>✅ Full lifetime access</li>
                            <li style={{ marginBottom: '0.75rem' }}>✅ {course.duration} curriculum</li>
                            <li style={{ marginBottom: '0.75rem' }}>✅ Direct Guru feedback</li>
                            <li style={{ marginBottom: '0.75rem' }}>✅ Certificate of completion</li>
                        </ul>
                    </div>
                </div>
            </div>
        </main>
    );
}
