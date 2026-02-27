"use client";

import { use, useState, useEffect } from "react";
import { publicApi } from "@/lib/publicApi";
import { Button } from "@/components/Button";
import Link from "next/link";

export default function CourseDetail({ params }) {
    const resolvedParams = use(params);
    const [course, setCourse] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadCourse();
    }, [resolvedParams.slug]);

    const loadCourse = async () => {
        setIsLoading(true);
        try {
            const data = await publicApi.getCourseBySlug(resolvedParams.slug);
            setCourse(data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>Loading course details...</div>;
    }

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
                            {course.categories?.name} • {(course.course_type || 'free').toUpperCase()}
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
                            <span>Mode: <strong>{course.unlock_mode === 'progressive' ? 'Step-by-Step' : 'Open Access'}</strong></span>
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
                        {course.description || "In this course, we explore deep spiritual truths and Vedic wisdom. Our curriculum is designed to guide you through a transformative journey of self-discovery and conscious living."}
                    </p>

                    <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '1.5rem' }}>Curriculum</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {course.lessons?.length > 0 ? course.lessons.map((lesson, i) => (
                            <Link key={lesson.id} href={`/courses/${course.slug}/${lesson.id}`} style={{ textDecoration: 'none' }}>
                                <div style={{
                                    padding: '1.5rem',
                                    backgroundColor: 'var(--card-bg)',
                                    border: '1px solid var(--border)',
                                    borderRadius: '12px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    transition: 'all 0.2s ease'
                                }} className="hover-shadow">
                                    <span style={{ fontWeight: '600', color: 'var(--foreground)' }}>Lesson {lesson.order_index || i + 1}: {lesson.title}</span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <span style={{ fontSize: '0.8rem', opacity: 0.5, color: 'var(--foreground)' }}>Video</span>
                                        {lesson.is_free_preview ? (
                                            <span style={{ fontSize: '0.75rem', backgroundColor: 'var(--saffron-light)', color: 'var(--maroon)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>FREE</span>
                                        ) : (
                                            <span style={{ opacity: 0.5 }}>🔒</span>
                                        )}
                                    </div>
                                </div>
                            </Link>
                        )) : (
                            <p style={{ opacity: 0.6 }}>Curriculum details coming soon...</p>
                        )}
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
                            <img src={course.image_url || 'https://images.unsplash.com/photo-1545062990-4a95e8e4b787?auto=format&fit=crop&w=800&q=80'} alt={course.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>

                        <h3 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1.5rem' }}>
                            {course.price || 'Free'}
                        </h3>

                        <Link href={course.lessons?.length > 0 ? `/courses/${course.slug}/${course.lessons[0].id}` : '#'}>
                            <Button variant="primary" style={{ width: '100%', marginBottom: '1rem' }}>
                                {course.price === "Free" || !course.price ? "Start Learning" : "Enroll Now"}
                            </Button>
                        </Link>

                        <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '2rem' }}>
                            30-Day Money-Back Guarantee
                        </p>

                        <ul style={{ textAlign: 'left', listStyle: 'none', padding: 0, fontSize: '0.9rem', opacity: 0.8 }}>
                            <li style={{ marginBottom: '0.75rem' }}>✅ Full lifetime access</li>
                            <li style={{ marginBottom: '0.75rem' }}>✅ {course.lessons?.length || 0} Lessons</li>
                            <li style={{ marginBottom: '0.75rem' }}>✅ Direct Guru feedback</li>
                            <li style={{ marginBottom: '0.75rem' }}>✅ Certificate of completion</li>
                        </ul>
                    </div>
                </div>
            </div>
        </main>
    );
}
