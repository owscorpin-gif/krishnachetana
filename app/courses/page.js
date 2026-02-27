"use client";

import { useState, useEffect } from "react";
import SectionHeading from "@/components/SectionHeading";
import CourseCard from "@/components/CourseCard";
import { publicApi } from "@/lib/publicApi";

export default function CoursesPage() {
    const [activeCategory, setActiveCategory] = useState("All");
    const [categories, setCategories] = useState([{ name: "All", slug: "All" }]);
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        loadCourses();
    }, [activeCategory]);

    const loadData = async () => {
        try {
            const cats = await publicApi.getCategories();
            setCategories([{ name: "All", slug: "All" }, ...cats]);
        } catch (err) {
            console.error("Error loading categories:", err);
        }
    };

    const loadCourses = async () => {
        setIsLoading(true);
        try {
            const data = await publicApi.getCourses(activeCategory === 'All' ? null : activeCategory);
            setCourses(data);
        } catch (err) {
            console.error("Error loading courses:", err);
        } finally {
            setIsLoading(false);
        }
    };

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
                            key={cat.id || cat.slug}
                            onClick={() => setActiveCategory(cat.slug)}
                            style={{
                                padding: '10px 24px',
                                borderRadius: '9999px',
                                border: activeCategory === cat.slug ? 'none' : '1px solid var(--border)',
                                backgroundColor: activeCategory === cat.slug ? 'var(--saffron)' : 'transparent',
                                color: activeCategory === cat.slug ? 'white' : 'var(--foreground)',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {cat.name}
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
                    {isLoading ? (
                        <p>Loading course catalog...</p>
                    ) : courses.length > 0 ? (
                        courses.map((course) => (
                            <CourseCard key={course.id} course={{
                                ...course,
                                image: course.image_url,
                                category: course.categories?.name
                            }} />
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
