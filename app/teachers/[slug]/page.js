"use client";

import { use, useEffect, useState } from "react";
import { publicApi } from "@/lib/publicApi";
import CourseCard from "@/components/CourseCard";
import { Button } from "@/components/Button";
import Link from "next/link";
import { formatImageUrl, DEFAULT_FALLBACK_IMAGE } from "@/lib/utils";

export default function TeacherProfile({ params }) {
    const resolvedParams = use(params);
    const [teacher, setTeacher] = useState(null);
    const [teacherCourses, setTeacherCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadTeacherData = async () => {
            try {
                const allTeachers = await publicApi.getTeachers();
                const foundTeacher = allTeachers.find(t => t.slug === resolvedParams.slug);

                if (foundTeacher) {
                    setTeacher(foundTeacher);
                    const allCourses = await publicApi.getCourses();
                    const foundCourses = allCourses.filter(c => c.teacher === foundTeacher.name);
                    setTeacherCourses(foundCourses);
                }
            } catch (err) {
                console.error("Error loading teacher profile:", err);
            } finally {
                setLoading(false);
            }
        };
        loadTeacherData();
    }, [resolvedParams.slug]);

    if (loading) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <p>Seeking the Wisdom Keeper...</p>
            </div>
        );
    }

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
                        width: '350px',
                        height: '350px',
                        borderRadius: '30px',
                        overflow: 'hidden',
                        backgroundColor: 'var(--card-bg)',
                        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <img 
                            src={formatImageUrl(teacher.image)} 
                            alt={teacher.name} 
                            referrerPolicy="no-referrer"
                            style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                            onError={(e) => {
                                e.target.src = DEFAULT_FALLBACK_IMAGE;
                                e.target.style.opacity = "0.7";
                            }}
                        />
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
                            {teacher.bio}
                        </p>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <Button 
                                variant="primary" 
                                onClick={() => document.getElementById('teacher-courses')?.scrollIntoView({ behavior: 'smooth' })}
                            >
                                View Courses ({teacherCourses.length})
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Courses by Teacher */}
            <section className="section-padding" id="teacher-courses">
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
