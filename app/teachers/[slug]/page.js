"use client";

import { use } from "react";
import { teachers } from "@/data/teachers";
import { courses } from "@/data/courses";
import CourseCard from "@/components/CourseCard";
import { Button } from "@/components/Button";
import Link from "next/link";

export default function TeacherProfile({ params }) {
    const resolvedParams = use(params);
    const teacher = teachers.find((t) => t.slug === resolvedParams.slug);
    const teacherCourses = courses.filter((c) => c.teacher === teacher?.name);

    if (!teacher) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2>Teacher not found</h2>
                <Link href="/teachers">Back to teachers</Link>
            </div>
        );
    }

    return (
        <main style={{ paddingTop: 'var(--nav-height)' }}>
            {/* Profile Header */}
            <section style={{ backgroundColor: 'var(--ivory)', padding: '80px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="container" style={{ display: 'flex', gap: '4rem', alignItems: 'center' }}>
                    <div style={{
                        width: '300px',
                        height: '300px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        border: '8px solid white',
                        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
                        flexShrink: 0
                    }}>
                        <img src={teacher.image} alt={teacher.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>

                    <div>
                        <span style={{ color: 'var(--saffron)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Master Teacher
                        </span>
                        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '3.5rem', marginBottom: '1rem' }}>
                            {teacher.name}
                        </h1>
                        <p style={{ fontSize: '1.2rem', color: 'var(--maroon)', fontWeight: '600', marginBottom: '1.5rem' }}>
                            {teacher.specialty}
                        </p>
                        <p style={{ fontSize: '1.1rem', lineHeight: '1.8', opacity: 0.8, maxWidth: '700px', marginBottom: '2rem' }}>
                            {teacher.bio} Lorem ipsum dolor sit amet, consectetur adipiscing elit. Satius est vitae, inquit, bona praeterita non effluere sapienti, mala meminisse non oportere.
                        </p>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <Button variant="primary">Follow Guru</Button>
                            <Button variant="outline">Watch Intro</Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Courses by Teacher */}
            <section className="section-padding">
                <div className="container">
                    <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '3rem' }}>
                        Courses by {teacher.name}
                    </h2>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                        gap: '2.5rem'
                    }}>
                        {teacherCourses.map((course) => (
                            <CourseCard key={course.id} course={course} />
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
