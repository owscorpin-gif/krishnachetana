"use client";

import { useState, useEffect } from "react";
import SectionHeading from "./SectionHeading";
import CourseCard from "./CourseCard";
import { publicApi } from "@/lib/publicApi";
import { Button } from "./Button";
import Link from "next/link";

export default function FeaturedCourses() {
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadFeaturedCourses();
    }, []);

    const loadFeaturedCourses = async () => {
        setIsLoading(true);
        try {
            const data = await publicApi.getCourses();
            // Show first 3 courses as featured
            setCourses(data.slice(0, 3));
        } catch (err) {
            console.warn("Could not load featured courses from database:", err?.message || err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <section className="section-padding spiritual-gradient">
            <div className="container">
                <SectionHeading
                    subtitle="Explore Our Curriculum"
                    title="Transformative Spiritual Courses"
                />

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: '2.5rem',
                    marginBottom: '4rem'
                }}>
                    {isLoading ? (
                        <p style={{ textAlign: 'center', gridColumn: '1/-1', opacity: 0.5 }}>Loading featured courses...</p>
                    ) : courses.length > 0 ? (
                        courses.map((course) => (
                            <CourseCard key={course.id} course={{
                                ...course,
                                image: course.image_url,
                                category: course.categories?.name
                            }} />
                        ))
                    ) : (
                        <p style={{ textAlign: 'center', gridColumn: '1/-1', opacity: 0.5 }}>No courses available.</p>
                    )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <Link href="/courses">
                        <Button variant="secondary">View All Courses</Button>
                    </Link>
                </div>
            </div>
        </section>
    );
}
