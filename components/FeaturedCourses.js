"use client";

import SectionHeading from "./SectionHeading";
import CourseCard from "./CourseCard";
import { courses } from "@/data/courses";
import { Button } from "./Button";
import Link from "next/link";

export default function FeaturedCourses() {
    // Show first 3 courses as featured
    const featuredCourses = courses.slice(0, 3);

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
                    {featuredCourses.map((course) => (
                        <CourseCard key={course.id} course={course} />
                    ))}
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
