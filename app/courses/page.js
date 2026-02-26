"use client";

import { useState } from "react";
import SectionHeading from "@/components/SectionHeading";
import CourseCard from "@/components/CourseCard";
import { courses } from "@/data/courses";

export default function CoursesPage() {
    const [activeCategory, setActiveCategory] = useState("All");

    const categories = ["All", "Live", "Self-paced", "Certification", "Teacher Training"];

    const filteredCourses = activeCategory === "All"
        ? courses
        : courses.filter(course => course.category === activeCategory);

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Learning Catalog"
                    title="All Spiritual Courses"
                    centered={false}
                />

                {/* Filters */}
                <div style={{
                    display: 'flex',
                    gap: '1rem',
                    marginBottom: '3rem',
                    overflowX: 'auto',
                    paddingBottom: '1rem',
                    scrollbarWidth: 'none'
                }} className="filter-scroll">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setActiveCategory(cat)}
                            style={{
                                padding: '10px 24px',
                                borderRadius: '9999px',
                                border: activeCategory === cat ? 'none' : '1px solid var(--border)',
                                backgroundColor: activeCategory === cat ? 'var(--saffron)' : 'transparent',
                                color: activeCategory === cat ? 'white' : 'var(--foreground)',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Course Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                    gap: '2.5rem',
                    marginBottom: '5rem'
                }}>
                    {filteredCourses.length > 0 ? (
                        filteredCourses.map((course) => (
                            <CourseCard key={course.id} course={course} />
                        ))
                    ) : (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '100px 0', opacity: 0.5 }}>
                            <p fontSize="1.2rem">No courses found in this category.</p>
                        </div>
                    )}
                </div>
            </div>

            <style jsx>{`
        .filter-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>
        </main>
    );
}
