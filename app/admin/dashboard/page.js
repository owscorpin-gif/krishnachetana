"use client";

import { useAuth } from "@/components/AuthContext";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/Button";
import SectionHeading from "@/components/SectionHeading";
import { adminApi } from "@/lib/adminApi";
import * as securityActions from "@/app/security_actions";
import { formatImageUrl, DEFAULT_FALLBACK_IMAGE, formatDriveUrl } from "@/lib/utils";

export default function AdminDashboardPage() {
    const { user, isAdmin, isSuperAdmin, adminAccess, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState("overview");
    const [isLoading, setIsLoading] = useState(false);
    const [data, setData] = useState({
        categories: [],
        courses: [],
        lessons: [],
        students: [],
        teachers: [],
        libraryItems: [],
        rituals: [],
        bookings: [],
        testimonials: [],
        stats: { students: 0, courses: 0, lessons: 0 }
    });

    // Invalidate BFCache on back-forward navigation
    useEffect(() => {
        const handlePageShow = (event) => {
            if (event.persisted) {
                window.location.reload();
            }
        };
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    // Protection
    useEffect(() => {
        if (!authLoading && !isAdmin) {
            window.location.replace("/admin/login");
        }
    }, [isAdmin, authLoading]);

    // Data Fetching
    useEffect(() => {
        if (isAdmin) {
            loadInitialData();
        }
    }, [isAdmin]);

    const loadInitialData = async () => {
        setIsLoading(true);
        try {
            // Helper to wrap promises and prevent entire chain failure
            const wrap = (promise, label) => promise.catch(err => {
                console.error(`Error loading ${label}:`, err.message || err);
                return null; // Return null so the rest can continue
            });

            const [categories, courses, students, stats, teachers, libraryItems, rituals, bookings, testimonials] = await Promise.all([
                wrap(adminApi.getCategories(), 'Categories'),
                wrap(adminApi.getCourses(), 'Courses'),
                wrap(adminApi.getStudents(), 'Students'),
                wrap(adminApi.getStats(), 'Stats'),
                wrap(adminApi.getTeachers(), 'Teachers'),
                wrap(adminApi.getLibraryItems(), 'Library Items'),
                wrap(adminApi.getRituals(), 'Rituals'),
                wrap(adminApi.getBookings(), 'Bookings'),
                wrap(adminApi.getTestimonials(), 'Testimonials')
            ]);
            
            setData(prev => ({ 
                ...prev, 
                categories: categories !== null ? categories : prev.categories, 
                courses: courses !== null ? courses : prev.courses, 
                students: students !== null ? students : prev.students, 
                stats: stats !== null ? stats : prev.stats, 
                teachers: teachers !== null ? teachers : prev.teachers, 
                libraryItems: libraryItems !== null ? libraryItems : prev.libraryItems, 
                rituals: rituals !== null ? rituals : prev.rituals, 
                bookings: bookings !== null ? bookings : prev.bookings,
                testimonials: testimonials !== null ? testimonials : prev.testimonials
            }));
        } catch (err) {
            console.error("Critical error in dashboard load:", err.message || err);
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading && !user) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)' }}>
                <p>Establishing Sacred Connection...</p>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', gap: '1rem' }}>
                <h2 style={{ color: 'var(--maroon)' }}>Access Denied</h2>
                <p>You do not have administrative privileges.</p>
                <Button onClick={() => router.push("/login")}>Go to Standard Login</Button>
            </div>
        );
    }

    const allTabs = [
        { id: "overview", label: "Overview", icon: "📊" },
        { id: "categories", label: "Categories", icon: "📁" },
        { id: "courses", label: "Courses", icon: "📚" },
        { id: "books", label: "Books", icon: "📖" },
        { id: "lessons", label: "Lessons", icon: "🎬" },
        { id: "quizzes", label: "Quizzes", icon: "🧠" },
        { id: "students", label: "Students", icon: "👥" },
        { id: "teachers", label: "Teachers", icon: "📿" },
        { id: "library", label: "Library", icon: "📜" },
        { id: "rituals", label: "Rituals & Pooja", icon: "🔥" },
        { id: "testimonials", label: "Voices of Transformation", icon: "💬" },
        { id: "security", label: "Security", icon: "🛡️" }
    ];

    let tabs = allTabs.filter(tab => {
        if (isSuperAdmin) return true;
        if (tab.id === 'overview') return true;
        if (tab.id === 'security') return false; 
        return adminAccess?.includes(tab.id) || adminAccess?.includes('all');
    });

    return (
        <main className="section-padding" style={{ minHeight: '100vh', paddingTop: 'calc(var(--nav-height, 150px) + 2rem)', backgroundColor: 'var(--background)' }}>
            <div className="container">
                <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', color: 'var(--maroon)', marginBottom: '0.5rem' }}>Admin Gateway</h1>
                        <p style={{ color: 'var(--sandalwood)' }}>Managing the Vessel of Wisdom</p>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <Button variant="outline" onClick={loadInitialData} disabled={isLoading}>
                            {isLoading ? "Syncing..." : "Refresh Data"}
                        </Button>
                    </div>
                </header>

                {/* Tabs */}
                <div style={{
                    display: 'flex',
                    gap: '1rem',
                    marginBottom: '3rem',
                    overflowX: 'auto',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--border)'
                }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '12px 24px',
                                borderRadius: '12px',
                                border: 'none',
                                backgroundColor: activeTab === tab.id ? 'var(--saffron)' : 'transparent',
                                color: activeTab === tab.id ? 'white' : 'var(--foreground)',
                                cursor: 'pointer',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                transition: 'all 0.3s ease',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <span>{tab.icon}</span> {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                    >
                        {activeTab === "overview" && <OverviewSection data={data} />}
                        {activeTab === "categories" && <CategoriesSection categories={data.categories} refresh={loadInitialData} />}
                        {activeTab === "courses" && <CoursesSection courses={data.courses} categories={data.categories} teachers={data.teachers} refresh={loadInitialData} />}
                        {activeTab === "books" && <BooksSection courses={data.courses} refresh={loadInitialData} />}
                        {activeTab === "lessons" && <LessonsSection courses={data.courses} refresh={loadInitialData} />}
                        {activeTab === "quizzes" && <QuizzesSection courses={data.courses} />}
                        {activeTab === "students" && <StudentsSection students={data.students} courses={data.courses} refresh={loadInitialData} />}
                        {activeTab === "teachers" && <TeachersSection teachers={data.teachers} refresh={loadInitialData} />}
                        {activeTab === "library" && <LibrarySection libraryItems={data.libraryItems} refresh={loadInitialData} />}
                        {activeTab === "rituals" && <RitualsSection data={data} refresh={loadInitialData} isSuperAdmin={isSuperAdmin} />}
                        {activeTab === "testimonials" && <TestimonialsSection testimonials={data.testimonials} refresh={loadInitialData} />}
                        {activeTab === "security" && isSuperAdmin && <SecuritySection />}
                    </motion.div>
                </AnimatePresence>
            </div>
        </main>
    );
}

// --- HELPERS ---

function ImagePreview({ url, label }) {
    const [hasError, setHasError] = useState(false);
    const formattedUrl = formatImageUrl(url);

    useEffect(() => {
        setHasError(false);
    }, [url]);

    if (!url) return null;

    return (
        <div style={{ marginTop: '0.8rem', borderRadius: '12px', overflow: 'hidden', border: '2px dashed var(--border)', padding: '10px', backgroundColor: 'rgba(0,0,0,0.02)' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--sandalwood)', marginBottom: '8px', fontWeight: '700', textTransform: 'uppercase' }}>
                {label} Live Preview
            </p>
            <div style={{ width: '100%', aspectRatio: '16/9', position: 'relative', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#eee' }}>
                <img 
                    src={formattedUrl} 
                    alt="Preview" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    referrerPolicy="no-referrer"
                    onError={() => setHasError(true)}
                />
                {hasError && (
                    <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(239, 68, 68, 0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center' }}>
                        <span style={{ fontSize: '1.5rem', marginBottom: '4px' }}>⚠️</span>
                        <p style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: '700' }}>Image Not Loading</p>
                        <p style={{ fontSize: '0.65rem', color: '#ef4444' }}>Check Drive sharing permissions!</p>
                    </div>
                )}
            </div>
            {!hasError && (
                <p style={{ fontSize: '0.65rem', color: '#10b981', marginTop: '6px', fontWeight: '600' }}>
                    ✓ Visible to public
                </p>
            )}
        </div>
    );
}

// --- SUB-COMPONENTS ---

function OverviewSection({ data }) {
    const stats = [
        { label: "Active Courses", value: data.courses.length, icon: "📚", color: 'var(--saffron)' },
        { label: "Total Categories", value: data.categories.length, icon: "📁", color: 'var(--maroon)' },
        { label: "Students Enrolled", value: data.stats?.students || 0, icon: "👥", color: 'var(--gold)' }
    ];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            {stats.map(stat => (
                <div key={stat.label} style={{
                    backgroundColor: 'var(--card-bg)',
                    padding: '2.5rem',
                    borderRadius: '24px',
                    border: '1px solid var(--border)',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
                }}>
                    <div style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>{stat.icon}</div>
                    <h3 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '0.5rem', color: 'var(--foreground)' }}>{stat.value}</h3>
                    <p style={{ color: 'var(--sandalwood)', fontWeight: '600' }}>{stat.label}</p>
                </div>
            ))}
        </div>
    );
}

function TeachersSection({ teachers, refresh }) {
    const [newItem, setNewItem] = useState({ name: '', slug: '', specialty: '', bio: '', image: '', course_count: 0 });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            console.log("[UI] Submitting Teacher Form...");
            await adminApi.createTeacher({
                ...newItem,
                image: newItem.image // Save raw URL, let components format it
            });
            alert("Sacred Teacher record successfully manifested in the database!");
            setNewItem({ name: '', slug: '', specialty: '', bio: '', image: '', course_count: 0 });
            await refresh();
        } catch (err) {
            console.error("[UI] Creation Error:", err);
            alert("Error creating teacher: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure you want to remove this teacher?")) return;
        try {
            await adminApi.deleteTeacher(id);
            await refresh();
        } catch (err) {
            alert("Error deleting: " + err.message);
        }
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
            {/* Form */}
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>Add New Teacher</h3>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                    <input
                        placeholder="Name (e.g. Swami Vidyananda)"
                        required
                        value={newItem.name}
                        onChange={e => setNewItem({ ...newItem, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })}
                        style={inputStyle}
                    />
                    <input
                        placeholder="Slug"
                        required
                        value={newItem.slug}
                        readOnly
                        style={{ ...inputStyle, backgroundColor: 'rgba(0,0,0,0.05)' }}
                    />
                    <input
                        placeholder="Specialty (e.g. Vedic Philosophy)"
                        required
                        value={newItem.specialty}
                        onChange={e => setNewItem({ ...newItem, specialty: e.target.value })}
                        style={inputStyle}
                    />
                    <textarea
                        placeholder="Biography"
                        required
                        value={newItem.bio}
                        onChange={e => setNewItem({ ...newItem, bio: e.target.value })}
                        style={{ ...inputStyle, minHeight: '100px' }}
                    />
                    <input
                        placeholder="Image URL"
                        required
                        value={newItem.image}
                        onChange={e => setNewItem({ ...newItem, image: e.target.value })}
                        style={inputStyle}
                    />
                    <ImagePreview url={newItem.image} label="Teacher Photo" />
                    <Button type="submit" disabled={loading} style={{ width: '100%' }}>
                        {loading ? "Creating..." : "Create Teacher"}
                    </Button>
                </form>
            </div>

            {/* List */}
            <div>
                <table style={tableStyle}>
                    <thead>
                        <tr style={tableHeaderStyle}>
                            <th>Image</th>
                            <th>Name</th>
                            <th>Specialty</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teachers.map(teacher => (
                            <tr key={teacher.id} style={tableRowStyle}>
                                <td>
                                    <img 
                                        src={formatImageUrl(teacher.image)} 
                                        alt={teacher.name} 
                                        style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                                        referrerPolicy="no-referrer"
                                        onError={(e) => {
                                            e.target.src = DEFAULT_FALLBACK_IMAGE;
                                            e.target.style.opacity = "0.7";
                                        }}
                                    />
                                </td>
                                <td style={{ fontWeight: '700' }}>{teacher.name}</td>
                                <td style={{ opacity: 0.6 }}>{teacher.specialty}</td>
                                <td>
                                    <button onClick={() => handleDelete(teacher.id)} style={deleteBtnStyle}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function LibrarySection({ libraryItems, refresh }) {
    const [newItem, setNewItem] = useState({ title: '', category: 'Articles', duration: '', image_url: '', content_url: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createLibraryItem({
                ...newItem,
                image_url: newItem.image_url // Save raw URL
            });
            setNewItem({ title: '', category: 'Articles', duration: '', image_url: '', content_url: '' });
            await refresh();
        } catch (err) {
            alert("Error creating library item: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Remove this library item?")) return;
        try {
            await adminApi.deleteLibraryItem(id);
            await refresh();
        } catch (err) {
            alert("Error deleting: " + err.message);
        }
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>Add Resource</h3>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                    <input placeholder="Title" required value={newItem.title} onChange={e => setNewItem({ ...newItem, title: e.target.value })} style={inputStyle} />
                    <select value={newItem.category} onChange={e => setNewItem({ ...newItem, category: e.target.value })} style={inputStyle}>
                        <option value="Articles">Articles</option>
                        <option value="Scriptures">Scriptures</option>
                        <option value="Audio">Audio</option>
                        <option value="Meditations">Meditations</option>
                    </select>
                    <input placeholder="Duration/Meta (e.g. 15 min, PDF)" value={newItem.duration} onChange={e => setNewItem({ ...newItem, duration: e.target.value })} style={inputStyle} />
                    <input placeholder="Thumbnail URL" value={newItem.image_url} onChange={e => setNewItem({ ...newItem, image_url: e.target.value })} style={inputStyle} />
                    <ImagePreview url={newItem.image_url} label="Resource Thumbnail" />
                    <input placeholder="Content URL (Drive / YouTube)" required value={newItem.content_url} onChange={e => setNewItem({ ...newItem, content_url: e.target.value })} style={inputStyle} />
                    <Button type="submit" disabled={loading} style={{ width: '100%' }}>
                        {loading ? "Adding..." : "Add to Library"}
                    </Button>
                </form>
            </div>
            <div>
                <table style={tableStyle}>
                    <thead>
                        <tr style={tableHeaderStyle}>
                            <th>Img</th>
                            <th>Title</th>
                            <th>Category</th>
                            <th>Meta</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {libraryItems?.map(item => (
                            <tr key={item.id} style={tableRowStyle}>
                                <td>
                                    <img 
                                        src={formatImageUrl(item.image_url)} 
                                        alt={item.title} 
                                        style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} 
                                        referrerPolicy="no-referrer"
                                        onError={(e) => {
                                            e.target.src = DEFAULT_FALLBACK_IMAGE;
                                            e.target.style.opacity = "0.7";
                                        }}
                                    />
                                </td>
                                <td style={{ fontWeight: '700' }}>{item.title}</td>
                                <td>{item.category}</td>
                                <td style={{ fontSize: '0.85rem', opacity: 0.7 }}>{item.duration}</td>
                                <td><button onClick={() => handleDelete(item.id)} style={deleteBtnStyle}>Delete</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function CategoriesSection({ categories, refresh }) {
    const [newItem, setNewItem] = useState({ name: '', slug: '', description: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createCategory(newItem);
            setNewItem({ name: '', slug: '', description: '' });
            await refresh();
        } catch (err) {
            alert("Error creating category: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure? This may affect courses in this category.")) return;
        try {
            await adminApi.deleteCategory(id);
            await refresh();
        } catch (err) {
            alert("Error deleting: " + err.message);
        }
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
            {/* Form */}
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>Add New Category</h3>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                    <input
                        placeholder="Name (e.g. Philosophy)"
                        required
                        value={newItem.name}
                        onChange={e => setNewItem({ ...newItem, name: e.target.value, slug: e.target.value.toLowerCase().replace(/ /g, '-') })}
                        style={inputStyle}
                    />
                    <input
                        placeholder="Slug"
                        required
                        value={newItem.slug}
                        readOnly
                        style={{ ...inputStyle, backgroundColor: 'rgba(0,0,0,0.05)' }}
                    />
                    <textarea
                        placeholder="Description"
                        value={newItem.description}
                        onChange={e => setNewItem({ ...newItem, description: e.target.value })}
                        style={{ ...inputStyle, minHeight: '100px' }}
                    />
                    <Button type="submit" disabled={loading} style={{ width: '100%' }}>
                        {loading ? "Creating..." : "Create Category"}
                    </Button>
                </form>
            </div>

            {/* List */}
            <div>
                <table style={tableStyle}>
                    <thead>
                        <tr style={tableHeaderStyle}>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {categories.map(cat => (
                            <tr key={cat.id} style={tableRowStyle}>
                                <td style={{ fontWeight: '700' }}>{cat.name}</td>
                                <td style={{ opacity: 0.6 }}>{cat.slug}</td>
                                <td>
                                    <button onClick={() => handleDelete(cat.id)} style={deleteBtnStyle}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function CoursesSection({ courses, categories, teachers, refresh }) {
    const [newItem, setNewItem] = useState({
        title: '', slug: '', category_id: '', course_type: 'free', unlock_mode: 'open',
        teacher: '', price: 'Free', image_url: '', description: '', start_date: '', level: 'Beginner'
    });
    const [loading, setLoading] = useState(false);



    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createCourse({
                ...newItem,
                image_url: newItem.image_url, // Save raw URL
                start_date: newItem.start_date ? new Date(newItem.start_date).toISOString() : null,
                level: newItem.level
            });
            alert("Sacred Course successfully launched!");
            setNewItem({
                title: '', slug: '', category_id: '', course_type: 'free', unlock_mode: 'open',
                teacher: '', price: 'Free', image_url: '', description: '', start_date: '', level: 'Beginner'
            });
            await refresh();
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure? All lessons and progress for this course will be deleted.")) return;
        try {
            await adminApi.deleteCourse(id);
            await refresh();
        } catch (err) {
            alert("Error deleting: " + err.message);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            {/* Form */}
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                <h3 style={{ marginBottom: '2rem', color: 'var(--maroon)' }}>Initialize New Course</h3>
                <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                        <input
                            placeholder="Course Title"
                            required
                            value={newItem.title}
                            onChange={e => setNewItem({ ...newItem, title: e.target.value, slug: e.target.value.toLowerCase().replace(/ /g, '-') })}
                            style={inputStyle}
                        />
                        <input
                            placeholder="Slug"
                            required
                            value={newItem.slug}
                            readOnly
                            style={{ ...inputStyle, backgroundColor: 'rgba(0,0,0,0.05)' }}
                        />
                        <select
                            required
                            value={newItem.category_id}
                            onChange={e => setNewItem({ ...newItem, category_id: e.target.value })}
                            style={inputStyle}
                        >
                            <option value="">Select Category</option>
                            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                        </select>
                        <select
                            value={newItem.teacher}
                            onChange={e => setNewItem({ ...newItem, teacher: e.target.value })}
                            style={inputStyle}
                            required
                        >
                            <option value="" disabled>Select a Teacher</option>
                            {teachers?.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                        </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <select
                                style={inputStyle}
                                value={newItem.level}
                                onChange={e => setNewItem({ ...newItem, level: e.target.value })}
                                required
                            >
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Advanced">Advanced</option>
                                <option value="Teacher Training">Teacher Training</option>
                            </select>
                            <select
                                style={inputStyle}
                                value={newItem.course_type}
                                onChange={e => setNewItem({ ...newItem, course_type: e.target.value, price: e.target.value === 'free' ? 'Free' : '' })}
                            >
                                <option value="free">Free Course</option>
                                <option value="paid">Paid Course</option>
                            </select>
                            <select
                                style={inputStyle}
                                value={newItem.unlock_mode}
                                onChange={e => setNewItem({ ...newItem, unlock_mode: e.target.value })}
                            >
                                <option value="open">Open Access</option>
                                <option value="progressive">Progressive (Sequential)</option>
                            </select>
                        </div>
                        <input
                            placeholder="Price (e.g. $49 or Free)"
                            value={newItem.price}
                            onChange={e => setNewItem({ ...newItem, price: e.target.value })}
                            style={inputStyle}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <input
                                placeholder="Image URL (1280x720 recommended for 16:9 display)"
                                value={newItem.image_url}
                                onChange={e => setNewItem({ ...newItem, image_url: e.target.value })}
                                style={inputStyle}
                            />
                            <ImagePreview url={newItem.image_url} label="Course Thumbnail" />
                        </div>
                        <input
                            type="datetime-local"
                            title="Start Date & Time (Optional)"
                            value={newItem.start_date}
                            onChange={e => setNewItem({ ...newItem, start_date: e.target.value })}
                            style={inputStyle}
                        />
                        <Button type="submit" disabled={loading} style={{ width: '100%', height: '52px' }}>
                            {loading ? "Deploying..." : "Launch Course"}
                        </Button>
                    </div>
                    <textarea
                        placeholder="Course Description"
                        value={newItem.description}
                        onChange={e => setNewItem({ ...newItem, description: e.target.value })}
                        style={{ ...inputStyle, gridColumn: 'span 2', minHeight: '100px' }}
                    />
                </form>
            </div>

            {/* List */}
            <table style={tableStyle}>
                <thead>
                    <tr style={tableHeaderStyle}>
                        <th style={{ width: '80px' }}>Thumbnail</th>
                        <th>Course</th>
                        <th>Level</th>
                        <th>Category</th>
                        <th>Start Date</th>
                        <th>Type</th>
                        <th>Mode</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {courses.map(course => (
                        <tr key={course.id} style={tableRowStyle}>
                            <td style={{ padding: '0.5rem' }}>
                                <div style={{
                                    width: '64px',
                                    aspectRatio: '16/9',
                                    borderRadius: '4px',
                                    overflow: 'hidden',
                                    backgroundColor: 'rgba(255,255,255,0.05)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    {course.image_url ? (
                                        <img
                                            src={formatImageUrl(course.image_url)}
                                            alt={course.title}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            referrerPolicy="no-referrer"
                                            onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '📚'; }}
                                        />
                                    ) : (
                                        <span>📚</span>
                                    )}
                                </div>
                            </td>
                            <td style={{ fontWeight: '700' }}>{course.title}</td>
                            <td>
                                <span style={{
                                    padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800',
                                    backgroundColor: 'var(--border)', color: 'var(--foreground)'
                                }}>
                                    {course.level || 'Beginner'}
                                </span>
                            </td>
                            <td>{course.categories?.name || 'N/A'}</td>
                            <td style={{ fontSize: '0.85rem' }}>{course.start_date ? new Date(course.start_date).toLocaleDateString() : 'N/A'}</td>
                            <td>
                                <span style={{
                                    padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase',
                                    backgroundColor: course.course_type === 'free' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                    color: course.course_type === 'free' ? '#10b981' : '#f59e0b'
                                }}>{course.course_type}</span>
                            </td>
                            <td style={{ fontSize: '0.85rem', opacity: 0.7 }}>{course.unlock_mode}</td>
                            <td>
                                <button onClick={() => handleDelete(course.id)} style={deleteBtnStyle}>Delete</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function BooksSection({ courses, refresh }) {
    const [selectedCourse, setSelectedCourse] = useState("");
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newItem, setNewItem] = useState({ title: '', google_drive_url: '', order_index: '' });

    useEffect(() => {
        if (selectedCourse) loadBooks();
    }, [selectedCourse]);

    const loadBooks = async () => {
        try {
            const data = await adminApi.getBooks(selectedCourse);
            setBooks(data);
            setNewItem(prev => ({ ...prev, order_index: data.length + 1 }));
        } catch (err) { console.error(err); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createBook({ ...newItem, course_id: selectedCourse });
            setNewItem({ title: '', google_drive_url: '', order_index: books.length + 2 });
            loadBooks();
            await refresh();
        } catch (err) { alert(err.message); } finally { setLoading(false); }
    };

    const handleDelete = async (id) => {
        if (!confirm("Remove this book? Lessons attached to it will become unassigned.")) return;
        try {
            await adminApi.deleteBook(id);
            loadBooks();
            await refresh();
        } catch (err) { alert(err.message); }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <select
                    style={{ ...inputStyle, width: '300px' }}
                    value={selectedCourse}
                    onChange={e => setSelectedCourse(e.target.value)}
                >
                    <option value="">Select Course to Manage Books</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
            </div>

            {selectedCourse && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
                    <div style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>Add New Book</h3>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label style={{ fontSize: '0.85rem', fontWeight: '700', opacity: 0.7 }}>Book Title</label>
                                <input
                                    placeholder="e.g. Bhagavad Gita Chapter 1"
                                    required
                                    value={newItem.title}
                                    onChange={e => setNewItem({ ...newItem, title: e.target.value })}
                                    style={inputStyle}
                                />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label style={{ fontSize: '0.85rem', fontWeight: '700', opacity: 0.7 }}>Google Drive Link (Optional)</label>
                                <input
                                    placeholder="https://drive.google.com/..."
                                    value={newItem.google_drive_url}
                                    onChange={e => setNewItem({ ...newItem, google_drive_url: e.target.value })}
                                    style={inputStyle}
                                />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label style={{ fontSize: '0.85rem', fontWeight: '700', opacity: 0.7 }}>Order Index</label>
                                <input
                                    type="number"
                                    required
                                    value={newItem.order_index}
                                    onChange={e => setNewItem({ ...newItem, order_index: e.target.value })}
                                    style={inputStyle}
                                />
                            </div>
                            <Button type="submit" disabled={loading} style={{ width: '100%', marginTop: '0.5rem' }}>Create Book</Button>
                        </form>
                    </div>

                    <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                        <table style={tableStyle}>
                            <thead>
                                <tr style={tableHeaderStyle}>
                                    <th>#</th>
                                    <th>Book Title</th>
                                    <th>Drive Link</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {books.length === 0 ? (
                                    <tr><td colSpan="4" style={{ textAlign: 'center', padding: '2rem', opacity: 0.5 }}>No books found for this course.</td></tr>
                                ) : books.map(book => (
                                    <tr key={book.id} style={tableRowStyle}>
                                        <td style={{ opacity: 0.5 }}>{book.order_index}</td>
                                        <td style={{ fontWeight: '700' }}>{book.title}</td>
                                        <td>
                                            {book.google_drive_url ? (
                                                <a href={formatDriveUrl(book.google_drive_url)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--saffron)', fontSize: '0.8rem' }}>View Link</a>
                                            ) : (
                                                <span style={{ opacity: 0.3 }}>N/A</span>
                                            )}
                                        </td>
                                        <td>
                                            <button onClick={() => handleDelete(book.id)} style={deleteBtnStyle}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

function LessonsSection({ courses, refresh }) {
    const [selectedCourse, setSelectedCourse] = useState("");
    const [selectedBook, setSelectedBook] = useState("");
    const [lessons, setLessons] = useState([]);
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newItem, setNewItem] = useState({ title: '', slug: '', youtube_url: '', order_index: '', is_free_preview: false, quiz_required: false, book_id: '' });

    useEffect(() => {
        if (selectedCourse) {
            loadLessons();
            loadBooks();
        } else {
            setLessons([]);
            setBooks([]);
        }
    }, [selectedCourse]);

    const loadLessons = async () => {
        try {
            const data = await adminApi.getLessons(selectedCourse);
            setLessons(data);
            setNewItem(prev => ({ ...prev, order_index: data.length + 1 }));
        } catch (err) { console.error(err); }
    };

    const loadBooks = async () => {
        try {
            const data = await adminApi.getBooks(selectedCourse);
            setBooks(data);
        } catch (err) { console.error(err); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createLesson({ ...newItem, course_id: selectedCourse });
            setNewItem({ title: '', slug: '', youtube_url: '', order_index: lessons.length + 2, is_free_preview: false, quiz_required: false });
            loadLessons();
        } catch (err) { alert(err.message); } finally { setLoading(false); }
    };

    const handleDelete = async (id) => {
        if (!confirm("Remove lesson?")) return;
        try {
            await adminApi.deleteLesson(id);
            loadLessons();
        } catch (err) { alert(err.message); }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ display: 'flex', gap: '1rem' }}>
                <select
                    style={{ ...inputStyle, width: '300px' }}
                    value={selectedCourse}
                    onChange={e => {
                        setSelectedCourse(e.target.value);
                        setSelectedBook("");
                    }}
                >
                    <option value="">Select Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>

                <select
                    style={{ ...inputStyle, width: '300px' }}
                    value={selectedBook}
                    onChange={e => setSelectedBook(e.target.value)}
                    disabled={!selectedCourse}
                >
                    <option value="">Show All Books</option>
                    <option value="none">Unassigned Lessons</option>
                    {books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                </select>
            </div>

            {selectedCourse && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
                    <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>Add Lesson</h3>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                            <input
                                placeholder="Lesson Title"
                                required
                                value={newItem.title}
                                onChange={e => setNewItem({ ...newItem, title: e.target.value, slug: e.target.value.toLowerCase().replace(/ /g, '-') })}
                                style={inputStyle}
                            />
                            <input
                                placeholder="YouTube URL (Unlisted OK)"
                                required
                                value={newItem.youtube_url}
                                onChange={e => setNewItem({ ...newItem, youtube_url: e.target.value })}
                                style={inputStyle}
                            />
                            <input
                                type="number"
                                placeholder="Order Index"
                                required
                                value={newItem.order_index}
                                onChange={e => setNewItem({ ...newItem, order_index: e.target.value })}
                                style={inputStyle}
                            />
                            <select
                                style={inputStyle}
                                value={newItem.book_id}
                                onChange={e => setNewItem({ ...newItem, book_id: e.target.value })}
                            >
                                <option value="">Select Book (Optional)</option>
                                {books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                            </select>
                            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input type="checkbox" checked={newItem.is_free_preview} onChange={e => setNewItem({ ...newItem, is_free_preview: e.target.checked })} />
                                    Free Preview
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input type="checkbox" checked={newItem.quiz_required} onChange={e => setNewItem({ ...newItem, quiz_required: e.target.checked })} />
                                    Required Quiz
                                </label>
                            </div>
                            <Button type="submit" disabled={loading} style={{ width: '100%' }}>Add to Curriculum</Button>
                        </form>
                    </div>

                    <table style={tableStyle}>
                        <thead>
                            <tr style={tableHeaderStyle}>
                                <th>#</th>
                                <th>Title</th>
                                <th>Free</th>
                                <th>Quiz</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lessons
                                .filter(l => !selectedBook || (selectedBook === 'none' ? !l.book_id : l.book_id === selectedBook))
                                .map(lesson => (
                                    <tr key={lesson.id} style={tableRowStyle}>
                                        <td style={{ opacity: 0.5 }}>{lesson.order_index}</td>
                                        <td style={{ fontWeight: '600' }}>
                                            <div>{lesson.title}</div>
                                            {!selectedBook && (
                                                <div style={{ fontSize: '0.7rem', opacity: 0.5 }}>
                                                    {lesson.book_id ? `Book: ${books.find(b => b.id === lesson.book_id)?.title || '...'}` : 'No Book'}
                                                </div>
                                            )}
                                        </td>
                                        <td>{lesson.is_free_preview ? '✅' : '❌'}</td>
                                        <td>{lesson.quiz_required ? '✅' : '❌'}</td>
                                        <td>
                                            <button onClick={() => handleDelete(lesson.id)} style={deleteBtnStyle}>Remove</button>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

function QuizzesSection({ courses }) {
    const [selectedCourse, setSelectedCourse] = useState("");
    const [selectedLesson, setSelectedLesson] = useState("");
    const [lessons, setLessons] = useState([]);
    const [quiz, setQuiz] = useState({ questions: [], passing_score: 80, is_live: false, is_active: true });
    const [savedQuiz, setSavedQuiz] = useState(null); // tracks last-saved state
    const [loading, setLoading] = useState(false);
    const [collapsedQs, setCollapsedQs] = useState({}); // tracks which questions are collapsed

    const isDirty = JSON.stringify(quiz) !== JSON.stringify(savedQuiz);

    useEffect(() => {
        if (selectedCourse) {
            adminApi.getLessons(selectedCourse).then(setLessons);
        }
    }, [selectedCourse]);

    useEffect(() => {
        if (selectedLesson) {
            adminApi.getQuiz(selectedLesson).then(data => {
                const initial = data
                    ? data
                    : { lesson_id: selectedLesson, questions: [], passing_score: 80, is_live: false, is_active: true };
                setQuiz(initial);
                setSavedQuiz(JSON.parse(JSON.stringify(initial)));
                setCollapsedQs({});
            });
        }
    }, [selectedLesson]);

    const addQuestion = () => {
        setQuiz({
            ...quiz,
            questions: [...quiz.questions, { question: '', options: ['', '', '', ''], correct_index: 0, explanation: '' }]
        });
    };

    const updateQuestion = (qIdx, data) => {
        const newQs = [...quiz.questions];
        newQs[qIdx] = { ...newQs[qIdx], ...data };
        setQuiz({ ...quiz, questions: newQs });
    };

    const deleteQuestion = (qIdx) => {
        if (!confirm(`Remove Question ${qIdx + 1}? This will be permanent after saving.`)) return;
        const newQs = quiz.questions.filter((_, i) => i !== qIdx);
        // Remap collapsed state
        const newCollapsed = {};
        Object.entries(collapsedQs).forEach(([k, v]) => {
            const ki = parseInt(k);
            if (ki < qIdx) newCollapsed[ki] = v;
            else if (ki > qIdx) newCollapsed[ki - 1] = v;
        });
        setCollapsedQs(newCollapsed);
        setQuiz({ ...quiz, questions: newQs });
    };

    const toggleCollapse = (qIdx) => {
        setCollapsedQs(prev => ({ ...prev, [qIdx]: !prev[qIdx] }));
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            await adminApi.saveQuiz(quiz);
            setSavedQuiz(JSON.parse(JSON.stringify(quiz)));
            alert("Quiz saved successfully!");
        } catch (err) { alert(err.message); } finally { setLoading(false); }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ display: 'flex', gap: '1rem' }}>
                <select
                    style={{ ...inputStyle, width: '300px' }}
                    value={selectedCourse}
                    onChange={e => setSelectedCourse(e.target.value)}
                >
                    <option value="">Select Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>

                <select
                    style={{ ...inputStyle, width: '300px' }}
                    value={selectedLesson}
                    onChange={e => setSelectedLesson(e.target.value)}
                    disabled={!selectedCourse}
                >
                    <option value="">Select Lesson</option>
                    {lessons.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
                </select>
            </div>

            {selectedLesson && (
                <div style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <h3 style={{ color: 'var(--maroon)', margin: 0 }}>Experience Check (Quiz)</h3>
                            <span style={{ fontSize: '0.78rem', padding: '3px 10px', borderRadius: '20px', fontWeight: '700', backgroundColor: 'rgba(139,90,43,0.1)', color: 'var(--saffron)' }}>
                                {quiz.questions.length} {quiz.questions.length === 1 ? 'Question' : 'Questions'}
                            </span>
                            {isDirty && (
                                <span style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '20px', fontWeight: '700', backgroundColor: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
                                    ● Unsaved Changes
                                </span>
                            )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '0.88rem', opacity: 0.65 }}>Passing Score %:</span>
                            <input type="number" value={quiz.passing_score} onChange={e => setQuiz({ ...quiz, passing_score: e.target.value })} style={{ ...inputStyle, width: '80px' }} />
                        </div>
                    </div>

                    {/* Quiz System Settings */}
                    <div style={{ 
                        display: 'flex', 
                        gap: '2rem', 
                        padding: '1.2rem', 
                        backgroundColor: 'rgba(0,0,0,0.02)', 
                        borderRadius: '16px', 
                        marginBottom: '2rem',
                        border: '1px solid var(--border)',
                        alignItems: 'center',
                        flexWrap: 'wrap'
                    }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', opacity: 0.5 }}>Test Mode</span>
                            <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: 'var(--background)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                                <button 
                                    onClick={() => setQuiz({ ...quiz, is_live: false })}
                                    style={{ 
                                        padding: '6px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '700',
                                        backgroundColor: !quiz.is_live ? 'var(--saffron)' : 'transparent',
                                        color: !quiz.is_live ? 'white' : 'var(--foreground)',
                                        transition: 'all 0.2s'
                                    }}
                                >Normal Test</button>
                                <button 
                                    onClick={() => setQuiz({ ...quiz, is_live: true })}
                                    style={{ 
                                        padding: '6px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '700',
                                        backgroundColor: quiz.is_live ? 'var(--maroon)' : 'transparent',
                                        color: quiz.is_live ? 'white' : 'var(--foreground)',
                                        transition: 'all 0.2s'
                                    }}
                                >Live Test ⚡</button>
                            </div>
                        </div>

                        {quiz.is_live && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', opacity: 0.5 }}>System Status</span>
                                <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: 'var(--background)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                                    <button 
                                        onClick={() => setQuiz({ ...quiz, is_active: true })}
                                        style={{ 
                                            padding: '6px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '700',
                                            backgroundColor: quiz.is_active ? '#10b981' : 'transparent',
                                            color: quiz.is_active ? 'white' : 'var(--foreground)',
                                            transition: 'all 0.2s'
                                        }}
                                    >System ON (Live)</button>
                                    <button 
                                        onClick={() => setQuiz({ ...quiz, is_active: false })}
                                        style={{ 
                                            padding: '6px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '700',
                                            backgroundColor: !quiz.is_active ? '#ef4444' : 'transparent',
                                            color: !quiz.is_active ? 'white' : 'var(--foreground)',
                                            transition: 'all 0.2s'
                                        }}
                                    >System OFF (Disabled)</button>
                                </div>
                            </div>
                        )}

                        <div style={{ flex: 1, minWidth: '200px', fontSize: '0.82rem', opacity: 0.6, fontStyle: 'italic' }}>
                            {quiz.is_live 
                                ? (quiz.is_active ? "The test is currently LIVE and visible to all eligible students." : "The test is CLOSED and disabled for students until you turn it ON.") 
                                : "Normal tests are always available to students as soon as they reach this lesson."}
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {/* Empty state */}
                        {quiz.questions.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '3rem', opacity: 0.42, border: '2px dashed var(--border)', borderRadius: '16px' }}>
                                <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem' }}>🧘</div>
                                <p style={{ fontWeight: '600', marginBottom: '0.3rem' }}>No questions yet</p>
                                <p style={{ fontSize: '0.84rem' }}>Click &quot;+ Add Question&quot; below to begin crafting this wisdom check.</p>
                            </div>
                        )}

                        {quiz.questions.map((q, qIdx) => (
                            <div key={qIdx} style={{ border: '1px solid var(--border)', borderRadius: '16px', backgroundColor: 'var(--background)', overflow: 'hidden' }}>
                                {/* Clickable header row */}
                                <div
                                    style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.85rem 1.1rem', borderBottom: collapsedQs[qIdx] ? 'none' : '1px solid var(--border)', backgroundColor: 'rgba(0,0,0,0.025)', cursor: 'pointer', userSelect: 'none' }}
                                    onClick={() => toggleCollapse(qIdx)}
                                >
                                    <span style={{ minWidth: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--maroon)', color: 'white', fontWeight: '800', fontSize: '0.73rem', flexShrink: 0 }}>Q{qIdx + 1}</span>
                                    <span style={{ flex: 1, fontWeight: '600', fontSize: '0.91rem', opacity: q.question ? 1 : 0.38, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {q.question || 'Tap to write question...'}
                                    </span>
                                    {q.options[q.correct_index] && (
                                        <span style={{ fontSize: '0.71rem', padding: '2px 8px', borderRadius: '10px', backgroundColor: 'rgba(16,185,129,0.1)', color: '#10b981', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                            ✓ {q.options[q.correct_index].slice(0, 20)}{q.options[q.correct_index].length > 20 ? '…' : ''}
                                        </span>
                                    )}
                                    <span style={{ fontSize: '1rem', opacity: 0.33, flexShrink: 0, display: 'inline-block', transform: collapsedQs[qIdx] ? 'rotate(-90deg)' : 'rotate(0deg)', transition: 'transform 0.18s ease' }}>▾</span>
                                    <button
                                        onClick={e => { e.stopPropagation(); deleteQuestion(qIdx); }}
                                        title={`Delete Question ${qIdx + 1}`}
                                        style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)', borderRadius: '8px', padding: '4px 9px', cursor: 'pointer', color: '#ef4444', fontSize: '0.77rem', fontWeight: '700', flexShrink: 0 }}
                                        onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.18)'}
                                        onMouseOut={e => e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.08)'}
                                    >🗑 Delete</button>
                                </div>

                                {/* Collapsible body */}
                                {!collapsedQs[qIdx] && (
                                    <div style={{ padding: '1.3rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <input
                                            placeholder="Question text?"
                                            value={q.question}
                                            onChange={e => updateQuestion(qIdx, { question: e.target.value })}
                                            style={{ ...inputStyle, fontWeight: '600' }}
                                        />
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                                            {q.options.map((opt, oIdx) => (
                                                <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 11px', borderRadius: '10px', border: `1px solid ${q.correct_index === oIdx ? '#10b981' : 'var(--border)'}`, backgroundColor: q.correct_index === oIdx ? 'rgba(16,185,129,0.06)' : 'transparent', transition: 'border-color 0.15s, background 0.15s' }}>
                                                    <input
                                                        type="radio"
                                                        name={`q-${qIdx}-correct`}
                                                        checked={q.correct_index === oIdx}
                                                        onChange={() => updateQuestion(qIdx, { correct_index: oIdx })}
                                                        title="Mark as correct answer"
                                                        style={{ accentColor: '#10b981', cursor: 'pointer', flexShrink: 0 }}
                                                    />
                                                    <span style={{ fontSize: '0.72rem', fontWeight: '800', opacity: 0.42, minWidth: '14px' }}>{String.fromCharCode(65 + oIdx)}</span>
                                                    <input
                                                        placeholder={`Option ${oIdx + 1}`}
                                                        value={opt}
                                                        onChange={e => {
                                                            const newOpts = [...q.options];
                                                            newOpts[oIdx] = e.target.value;
                                                            updateQuestion(qIdx, { options: newOpts });
                                                        }}
                                                        style={{ ...inputStyle, fontSize: '0.85rem', border: 'none', padding: '2px 0', background: 'transparent', flex: 1 }}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                        <input
                                            placeholder="Explanation for correct answer (shown to student after quiz)..."
                                            value={q.explanation}
                                            onChange={e => updateQuestion(qIdx, { explanation: e.target.value })}
                                            style={{ ...inputStyle, fontSize: '0.83rem', fontStyle: 'italic', opacity: 0.72 }}
                                        />
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Action bar */}
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            <Button variant="outline" onClick={addQuestion}>+ Add Question</Button>
                            <Button onClick={handleSave} disabled={loading} style={{ minWidth: '155px' }}>
                                {loading ? 'Saving...' : isDirty ? '💾 Save Quiz' : '✓ Saved'}
                            </Button>
                            {isDirty && <span style={{ fontSize: '0.78rem', opacity: 0.52 }}>Unsaved changes — click Save Quiz to persist.</span>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function StudentsSection({ students, courses, refresh }) {
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [studentDetail, setStudentDetail] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleViewDetail = async (student) => {
        setSelectedStudent(student);
        setLoading(true);
        try {
            const detail = await adminApi.getStudentProgress(student.id);
            setStudentDetail(detail);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: selectedStudent ? '1fr 1.5fr' : '1fr', gap: '2rem', transition: 'all 0.3s ease' }}>
                {/* Students List */}
                <div style={{ backgroundColor: 'var(--card-bg)', borderRadius: '24px', border: '1px solid var(--border)', overflow: 'hidden' }}>
                    <table style={tableStyle}>
                        <thead>
                            <tr style={tableHeaderStyle}>
                                <th style={{ padding: '1.5rem' }}>Student</th>
                                <th>Contact</th>
                                <th>Enrolled</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.length > 0 ? students.map(student => (
                                <tr key={student.id} style={{ ...tableRowStyle, backgroundColor: selectedStudent?.id === student.id ? 'rgba(var(--saffron-rgb), 0.05)' : 'transparent' }}>
                                    <td style={{ padding: '1.2rem 1.5rem' }}>
                                        <div style={{ fontWeight: '700', color: 'var(--foreground)' }}>{student.full_name || 'Anonymous Soul'}</div>
                                        <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>ID: {student.id.slice(0, 8)}...</div>
                                    </td>
                                    <td>
                                        <div style={{ fontSize: '0.9rem' }}>{student.email}</div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--sandalwood)' }}>{student.mobile || 'No Mobile'}</div>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <span style={{ fontWeight: '800', color: 'var(--maroon)' }}>{student.enrollments?.length || 0}</span>
                                    </td>
                                    <td>
                                        <button onClick={() => handleViewDetail(student)} style={{ ...deleteBtnStyle, color: 'var(--saffron)' }}>View Progress</button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" style={{ padding: '3rem', textAlign: 'center', opacity: 0.5 }}>No students have embarked on the journey yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Student Details (Progress Report) */}
                {selectedStudent && (
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '24px', border: '1px solid var(--border)' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                            <div>
                                <h3 style={{ color: 'var(--maroon)', fontSize: '1.8rem', marginBottom: '0.3rem' }}>Progress Report</h3>
                                <p style={{ fontWeight: '600' }}>{selectedStudent.full_name}</p>
                            </div>
                            <button onClick={() => setSelectedStudent(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem' }}>✕</button>
                        </div>

                        {loading ? (
                            <div style={{ padding: '3rem', textAlign: 'center' }}>Gathering wisdom artifacts...</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                {/* Course Specific Progress */}
                                {courses.map(course => {
                                    const enrollment = selectedStudent.enrollments?.find(e => e.course_id === course.id);
                                    if (!enrollment) return null;

                                    const courseProgress = studentDetail?.progress.filter(p => p.lessons.course_id === course.id) || [];
                                    const completedLessons = courseProgress.filter(p => p.is_completed).length;
                                    const totalLessonsInCourse = courseProgress.length > 0 ? courseProgress.length : 0; // This is a simplification

                                    return (
                                        <div key={course.id} style={{ padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border)', backgroundColor: 'var(--background)' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                                <h4 style={{ fontWeight: '700' }}>{course.title}</h4>
                                                <span style={{
                                                    fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px',
                                                    backgroundColor: enrollment.status === 'completed' ? 'var(--gold)' : 'rgba(0,0,0,0.05)',
                                                    color: enrollment.status === 'completed' ? 'white' : 'inherit'
                                                }}>
                                                    {enrollment.status.toUpperCase()}
                                                </span>
                                            </div>

                                            {/* Progress Bar placeholder - assuming we have lesson counts */}
                                            <div style={{ marginBottom: '1rem' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem', opacity: 0.7 }}>
                                                    <span>Course Progress</span>
                                                    <span>{completedLessons} lessons completed</span>
                                                </div>
                                                <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                                                    <div style={{ width: '50%', height: '100%', backgroundColor: 'var(--saffron)', borderRadius: '4px' }}></div>
                                                </div>
                                            </div>

                                            {/* Certificate Info */}
                                            {studentDetail?.certificates.find(c => c.course_id === course.id) ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#10b981' }}>
                                                    <span>📜 Certificate Issued</span>
                                                    <span>•</span>
                                                    <span>{new Date(studentDetail.certificates.find(c => c.course_id === course.id).issue_date).toLocaleDateString()}</span>
                                                </div>
                                            ) : enrollment.status === 'completed' ? (
                                                <Button size="small" variant="outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>Issue Certificate</Button>
                                            ) : null}
                                        </div>
                                    );
                                })}

                                {selectedStudent.enrollments?.length === 0 && (
                                    <p style={{ opacity: 0.5, textAlign: 'center' }}>This student has not yet enrolled in any wisdom paths.</p>
                                )}
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
}


function RitualsSection({ data, refresh, isSuperAdmin }) {
    const [subTab, setSubTab] = useState("bookings"); // or rituals
    const [loading, setLoading] = useState(false);
    const [newRitual, setNewRitual] = useState({ id: null, title: '', description: '', price: 'From $108', video_url: '' });

    const handleCreateRitual = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.manageRitual(newRitual);
            setNewRitual({ id: null, title: '', description: '', price: 'From $108', video_url: '' });
            await refresh();
        } catch (err) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleEditSelect = (ritual) => {
        setNewRitual({
            id: ritual.id,
            title: ritual.title,
            description: ritual.description || '',
            price: ritual.price || 'From $108',
            video_url: ritual.video_url || ''
        });
        // Optional: Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setNewRitual({ id: null, title: '', description: '', price: 'From $108', video_url: '' });
    };

    const handleUpdateStatus = async (id, status) => {
        try {
            await adminApi.updateBookingStatus(id, status);
            await refresh();
        } catch (err) { alert(err.message); }
    };

    const handleAssignAdmin = async (bookingId, adminId) => {
        try {
            await adminApi.assignBookingAdmin(bookingId, adminId);
            await refresh();
        } catch (err) { alert(err.message); }
    };

    const handleDeleteBooking = async (id) => {
        if (!confirm("Are you sure you want to permanently delete this booking record?")) return;
        try {
            await adminApi.deleteBooking(id);
            await refresh();
        } catch (err) { alert(err.message); }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                <button 
                    onClick={() => setSubTab("bookings")} 
                    style={{ background: 'none', border: 'none', padding: '10px 20px', cursor: 'pointer', fontWeight: '700', color: subTab === 'bookings' ? 'var(--saffron)' : 'var(--foreground)', opacity: subTab === 'bookings' ? 1 : 0.5 }}
                >
                    Bookings Queue ({data.bookings?.filter(b => b.status === 'pending').length || 0})
                </button>
                <button 
                    onClick={() => setSubTab("manage")} 
                    style={{ background: 'none', border: 'none', padding: '10px 20px', cursor: 'pointer', fontWeight: '700', color: subTab === 'manage' ? 'var(--saffron)' : 'var(--foreground)', opacity: subTab === 'manage' ? 1 : 0.5 }}
                >
                    Manage Ritual Types
                </button>
            </div>

            {subTab === "manage" && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem' }}>
                    <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                        <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>
                            {newRitual.id ? "Edit Sacred Ritual" : "Add New Yagya/Pooja"}
                        </h3>
                        <form onSubmit={handleCreateRitual} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                            <input placeholder="Title (e.g. Maha Mrityunjaya Japa)" required value={newRitual.title} onChange={e => setNewRitual({...newRitual, title: e.target.value})} style={inputStyle} />
                            <textarea placeholder="Description" value={newRitual.description} onChange={e => setNewRitual({...newRitual, description: e.target.value})} style={{ ...inputStyle, minHeight: '100px' }} />
                            <input placeholder="Price Display (e.g. From $108)" value={newRitual.price} onChange={e => setNewRitual({...newRitual, price: e.target.value})} style={inputStyle} />
                            <input placeholder="YouTube Video URL (Preferred)" value={newRitual.video_url} onChange={e => setNewRitual({...newRitual, video_url: e.target.value})} style={inputStyle} />
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <Button type="submit" disabled={loading} style={{ flex: 1 }}>
                                    {loading ? "Saving..." : newRitual.id ? "Update Ritual" : "Manifest Ritual"}
                                </Button>
                                {newRitual.id && (
                                    <button type="button" onClick={handleCancelEdit} style={{ padding: '0 20px', borderRadius: '12px', border: '1px solid var(--border)', background: 'none', cursor: 'pointer' }}>
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                    <div>
                        <table style={tableStyle}>
                            <thead>
                                <tr style={tableHeaderStyle}>
                                    <th>Title</th>
                                    <th>Price</th>
                                    <th>Video</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.rituals?.map(ritual => (
                                    <tr key={ritual.id} style={tableRowStyle}>
                                        <td style={{ fontWeight: '700' }}>{ritual.title}</td>
                                        <td>{ritual.price}</td>
                                        <td style={{ fontSize: '0.8rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ritual.video_url || 'None'}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: '1rem' }}>
                                                <button style={{ ...deleteBtnStyle, color: 'var(--saffron)' }} onClick={() => handleEditSelect(ritual)}>Edit</button>
                                                <button style={deleteBtnStyle} onClick={async () => { if(confirm("Remove?")) { await adminApi.manageRitual({...ritual, delete: true}); await refresh(); } }}>Delete</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {subTab === "bookings" && (
                <div>
                    <table style={tableStyle}>
                        <thead>
                            <tr style={tableHeaderStyle}>
                                <th>Date</th>
                                <th>Ritual</th>
                                <th>User Info</th>
                                <th>Status</th>
                                {isSuperAdmin && <th>Assign Admin</th>}
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.bookings?.map(booking => (
                                <tr key={booking.id} style={tableRowStyle}>
                                    <td style={{ fontSize: '0.85rem' }}>{new Date(booking.created_at).toLocaleDateString()}</td>
                                    <td style={{ fontWeight: '700' }}>{booking.rituals?.title || 'Loading...'}</td>
                                    <td>
                                        <div style={{ fontWeight: '600' }}>{booking.user_name}</div>
                                        <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>Mb: {booking.mobile}</div>
                                        {booking.whatsapp && <div style={{ fontSize: '0.8rem', color: '#25D366' }}>WA: {booking.whatsapp}</div>}
                                    </td>
                                    <td>
                                        <span style={{ 
                                            padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase',
                                            backgroundColor: booking.status === 'pending' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                            color: booking.status === 'pending' ? '#f59e0b' : '#10b981'
                                        }}>{booking.status}</span>
                                        {booking.assigned_admin?.full_name && (
                                            <div style={{ fontSize: '10px', marginTop: '4px', opacity: 0.7, color: 'var(--maroon)' }}>
                                                Admin: {booking.assigned_admin.full_name}
                                            </div>
                                        )}
                                    </td>
                                    {isSuperAdmin && (
                                        <td>
                                            <select 
                                                style={{ ...inputStyle, padding: '4px', fontSize: '0.8rem' }}
                                                value={booking.assigned_admin_id || ''}
                                                onChange={(e) => handleAssignAdmin(booking.id, e.target.value)}
                                            >
                                                <option value="">Assign Advisor...</option>
                                                {/* Profiles with admin or super_admin roles */}
                                                {data.students?.filter(s => s.role === 'admin' || s.role === 'super_admin').map(a => (
                                                    <option key={a.id} value={a.id}>{a.full_name}</option>
                                                ))}
                                            </select>
                                        </td>
                                    )}
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                            {/* WhatsApp Contact Button */}
                                            <a
                                                href={`https://wa.me/${(booking.whatsapp || booking.mobile || '').replace(/[^0-9]/g, '')}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title={`Contact on WhatsApp: ${booking.whatsapp || booking.mobile}`}
                                                style={{
                                                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                                                    backgroundColor: '#25D366', color: 'white',
                                                    padding: '4px 10px', borderRadius: '6px',
                                                    fontSize: '0.75rem', fontWeight: '700',
                                                    textDecoration: 'none', whiteSpace: 'nowrap'
                                                }}
                                            >
                                                <svg width="12" height="12" viewBox="0 0 32 32" fill="white"><path d="M16 0C7.163 0 0 7.163 0 16c0 2.82.737 5.47 2.027 7.773L0 32l8.437-2.012A15.934 15.934 0 0 0 16 32c8.837 0 16-7.163 16-16S24.837 0 16 0Zm0 29.333a13.28 13.28 0 0 1-6.773-1.853l-.485-.29-5.008 1.194 1.265-4.876-.316-.5A13.267 13.267 0 0 1 2.667 16C2.667 8.637 8.637 2.667 16 2.667S29.333 8.637 29.333 16 23.363 29.333 16 29.333Zm7.273-9.864c-.4-.2-2.364-1.166-2.73-1.3-.366-.133-.633-.2-.9.2-.266.4-1.033 1.3-1.266 1.566-.234.267-.467.3-.867.1-.4-.2-1.688-.622-3.215-1.983-1.188-1.06-1.99-2.37-2.223-2.77-.232-.4-.025-.617.175-.816.18-.18.4-.466.6-.7.2-.233.266-.4.4-.666.133-.267.066-.5-.033-.7-.1-.2-.9-2.168-1.233-2.967-.324-.78-.654-.674-.9-.686l-.766-.013c-.267 0-.7.1-1.067.5-.367.4-1.4 1.367-1.4 3.334s1.433 3.867 1.633 4.133c.2.267 2.82 4.305 6.833 6.034 4.013 1.73 4.013 1.153 4.747 1.083.733-.067 2.364-.967 2.697-1.9.333-.933.333-1.733.233-1.9-.1-.167-.366-.267-.766-.467Z"/></svg>
                                                WA
                                            </a>
                                            <button 
                                                onClick={() => handleUpdateStatus(booking.id, 'confirmed')} 
                                                style={{ ...deleteBtnStyle, backgroundColor: '#10b981', color: 'white', border: 'none', padding: '4px 8px' }}
                                            >Confirm</button>
                                            <button 
                                                onClick={() => handleUpdateStatus(booking.id, 'completed')} 
                                                style={{ ...deleteBtnStyle, backgroundColor: 'var(--maroon)', color: 'white', border: 'none', padding: '4px 8px' }}
                                            >Complete</button>
                                            
                                            {isSuperAdmin && (
                                                <button 
                                                    onClick={() => handleDeleteBooking(booking.id)} 
                                                    style={{ ...deleteBtnStyle, border: '1px solid var(--border)', padding: '4px 8px' }}
                                                >Delete</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--background)',
    color: 'var(--foreground)',
    fontSize: '0.95rem',
    outline: 'none'
};

const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    backgroundColor: 'var(--card-bg)',
    borderRadius: '16px',
    overflow: 'hidden'
};

const tableHeaderStyle = {
    backgroundColor: 'rgba(0,0,0,0.02)',
    fontSize: '0.8rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05rem',
    opacity: 0.6,
    borderBottom: '1px solid var(--border)'
};

const tableRowStyle = {
    borderBottom: '1px solid var(--border)',
    transition: 'background 0.2s ease'
};

const deleteBtnStyle = {
    background: 'none',
    border: 'none',
    color: '#f43f5e',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '0.85rem'
};

function SecuritySection() {
    const [logs, setLogs] = useState([]);
    const [blockedIps, setBlockedIps] = useState([]);
    const [attempts, setAttempts] = useState([]);
    const [activeSessions, setActiveSessions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [l, b, a, s] = await Promise.all([
                securityActions.getSecurityLogs(30),
                securityActions.getBlockedIps(),
                securityActions.getLoginAttempts(),
                securityActions.getActiveSessions(50)
            ]);
            setLogs(l);
            setBlockedIps(b);
            setAttempts(a);
            setActiveSessions(s);
        } catch (err) {
            console.error("Security data error:", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleUnblock = async (ip) => {
        if (!confirm(`Unblock IP ${ip}?`)) return;
        const res = await securityActions.unblockIp(ip);
        if (res.success) loadData();
        else alert(res.error);
    };

    const handleUnlock = async (email) => {
        if (!confirm(`Unlock account ${email}?`)) return;
        const res = await securityActions.unlockAccount(email);
        if (res.success) loadData();
        else alert(res.error);
    };

    if (isLoading) return <p style={{ textAlign: 'center', padding: '3rem' }}>Fetching security intelligence...</p>;

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>

            {/* Real-time Logs */}
            <div style={securityCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingRight: '1rem', borderBottom: '1px solid var(--border)', backgroundColor: 'rgba(var(--saffron-rgb), 0.02)' }}>
                    <h3 style={{ ...securityHeaderStyle, borderBottom: 'none' }}>🛡️ Threat Intelligence</h3>
                    <Button variant="outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={async () => {
                        try {
                            await adminApi.exportSecurityLogs();
                        } catch (err) {
                            alert(err.message);
                        }
                    }}>
                        📥 Export CSV
                    </Button>
                </div>
                <div style={scrollContainerStyle}>
                    {logs.map(log => {
                        const isError = log.event_type === 'SYSTEM_ERROR';
                        const errorMessage = log.metadata?.message || log.metadata?.error || '';
                        
                        return (
                            <div key={log.id} style={{
                                ...logItemStyle,
                                borderLeft: isError ? '3px solid #ef4444' : '3px solid transparent',
                                backgroundColor: isError ? 'rgba(239, 68, 68, 0.02)' : 'transparent'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                    <span style={{
                                        fontSize: '10px',
                                        fontWeight: '800',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        backgroundColor: isError ? 'rgba(239, 68, 68, 0.1)' : log.severity === 'high' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                                        color: isError ? '#ef4444' : log.severity === 'high' ? '#f59e0b' : '#6b7280'
                                    }}>{log.event_type}</span>
                                    <span style={{ fontSize: '10px', opacity: 0.5 }}>{new Date(log.created_at).toLocaleTimeString()}</span>
                                </div>
                                <div style={{ fontSize: '0.8rem', fontWeight: '600', color: isError ? '#ef4444' : 'inherit' }}>{log.ip_address || 'Internal System'}</div>
                                
                                {isError && errorMessage && (
                                    <div style={{ 
                                        marginTop: '0.4rem', 
                                        padding: '8px', 
                                        backgroundColor: 'rgba(239, 68, 68, 0.05)', 
                                        borderRadius: '8px',
                                        fontSize: '11px',
                                        fontWeight: '600',
                                        color: '#b91c1c',
                                        border: '1px solid rgba(239, 68, 68, 0.1)'
                                    }}>
                                        🚨 {errorMessage}
                                    </div>
                                )}

                                <pre style={{ 
                                    fontSize: '9px', 
                                    marginTop: '0.6rem', 
                                    color: 'var(--sandalwood)', 
                                    whiteSpace: 'pre-wrap',
                                    opacity: isError ? 0.7 : 0.5,
                                    maxHeight: '100px',
                                    overflowY: 'auto'
                                }}>
                                    {JSON.stringify(log.metadata, null, 2)}
                                </pre>
                            </div>
                        );
                    })}
                    {logs.length === 0 && <p style={{ textAlign: 'center', opacity: 0.5, padding: '2rem' }}>Peace prevails. No threats detected.</p>}
                </div>
            </div>

            {/* Blocked IPs */}
            <div style={securityCardStyle}>
                <h3 style={securityHeaderStyle}>🚫 Perimeter Defense (Blocked IPs)</h3>
                <div style={scrollContainerStyle}>
                    {blockedIps.map(block => (
                        <div key={block.id} style={{ ...logItemStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontWeight: '700' }}>{block.ip_address}</div>
                                <div style={{ fontSize: '11px', opacity: 0.6 }}>Blocked: {new Date(block.blocked_at).toLocaleDateString()}</div>
                                <div style={{ fontSize: '10px', fontStyle: 'italic', marginTop: '2px' }}>{block.reason}</div>
                            </div>
                            <button onClick={() => handleUnblock(block.ip_address)} style={unblockBtnStyle}>Unblock</button>
                        </div>
                    ))}
                    {blockedIps.length === 0 && <p style={{ textAlign: 'center', opacity: 0.5, padding: '2rem' }}>Gateway is open to all souls.</p>}
                </div>
            </div>

            {/* Locked Accounts */}
            <div style={securityCardStyle}>
                <h3 style={securityHeaderStyle}>🔐 Account Fortification</h3>
                <div style={scrollContainerStyle}>
                    {attempts.filter(a => a.is_locked).map(lock => (
                        <div key={lock.id} style={{ ...logItemStyle, borderLeft: '3px solid var(--maroon)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ fontWeight: '700' }}>{lock.email}</div>
                                <button onClick={() => handleUnlock(lock.email)} style={unblockBtnStyle}>Unlock</button>
                            </div>
                            <div style={{ fontSize: '11px', marginTop: '4px' }}>
                                Attempts: <span style={{ color: 'var(--maroon)', fontWeight: '800' }}>{lock.attempt_count}</span>
                            </div>
                            <div style={{ fontSize: '10px', opacity: 0.6, marginTop: '2px' }}>
                                Unlocks: {new Date(lock.unlock_at).toLocaleString()}
                            </div>
                        </div>
                    ))}
                    {attempts.filter(a => a.is_locked).length === 0 && <p style={{ textAlign: 'center', opacity: 0.5, padding: '2rem' }}>All students are freely exploring.</p>}
                </div>
            </div>

            {/* Active Sessions Tracking */}
            <div style={{ ...securityCardStyle, gridColumn: '1 / -1' }}>
                <h3 style={securityHeaderStyle}>📍 Live Sessions & Device Tracking</h3>
                <div style={{ padding: '1rem', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                                <th style={{ padding: '0.8rem' }}>User</th>
                                <th style={{ padding: '0.8rem' }}>Device Info</th>
                                <th style={{ padding: '0.8rem' }}>IP Address</th>
                                <th style={{ padding: '0.8rem' }}>Suspicious Score</th>
                                <th style={{ padding: '0.8rem' }}>Last Active</th>
                                <th style={{ padding: '0.8rem' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {activeSessions.map(session => (
                                <tr key={session.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '0.8rem' }}>
                                        <div style={{ fontWeight: '700' }}>{session.profiles?.full_name || 'Unknown'}</div>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.6 }}>{session.profiles?.email}</div>
                                    </td>
                                    <td style={{ padding: '0.8rem', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {session.device_info}
                                    </td>
                                    <td style={{ padding: '0.8rem' }}>{session.ip_address}</td>
                                    <td style={{ padding: '0.8rem' }}>
                                        <div style={{
                                            padding: '4px 8px',
                                            borderRadius: '6px',
                                            display: 'inline-block',
                                            fontWeight: '700',
                                            backgroundColor: session.suspicious_score > 50 ? 'rgba(239, 68, 68, 0.1)' : session.suspicious_score > 20 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                            color: session.suspicious_score > 50 ? '#ef4444' : session.suspicious_score > 20 ? '#f59e0b' : '#10b981'
                                        }}>
                                            {session.suspicious_score || 0}
                                        </div>
                                    </td>
                                    <td style={{ padding: '0.8rem' }}>{new Date(session.last_active_at).toLocaleString()}</td>
                                    <td style={{ padding: '0.8rem' }}>
                                        <span style={{
                                            padding: '2px 8px',
                                            borderRadius: '99px',
                                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                            color: '#10b981',
                                            fontSize: '0.7rem',
                                            fontWeight: '800'
                                        }}>ACTIVE</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {activeSessions.length === 0 && <p style={{ textAlign: 'center', opacity: 0.5, padding: '2rem' }}>No active sessions recorded.</p>}
                </div>
            </div>
        </div>
    );
}

const securityCardStyle = {
    backgroundColor: 'var(--card-bg)',
    borderRadius: '24px',
    border: '1px solid var(--border)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '600px'
};

const securityHeaderStyle = {
    padding: '1.5rem',
    borderBottom: '1px solid var(--border)',
    fontSize: '1.1rem',
    color: 'var(--maroon)',
    fontWeight: '700',
    backgroundColor: 'rgba(var(--saffron-rgb), 0.02)'
};

const scrollContainerStyle = {
    padding: '1rem',
    overflowY: 'auto',
    flex: 1
};

const logItemStyle = {
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    marginBottom: '1rem',
    backgroundColor: 'var(--background)',
    transition: 'transform 0.2s ease'
};

const unblockBtnStyle = {
    backgroundColor: 'transparent',
    border: '1px solid var(--maroon)',
    color: 'var(--maroon)',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
};

// --- TESTIMONIALS (VOICES OF TRANSFORMATION) SECTION ---
function TestimonialsSection({ testimonials = [], refresh }) {
    const [formData, setFormData] = useState({ name: '', role: '', content: '', avatar: '', rating: 5 });
    const [editingItem, setEditingItem] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (editingItem) {
                await adminApi.updateTestimonial(editingItem.id, formData);
                alert("Sacred story updated successfully!");
                setEditingItem(null);
            } else {
                await adminApi.createTestimonial(formData);
                alert("Sacred story manifested successfully!");
            }
            setFormData({ name: '', role: '', content: '', avatar: '', rating: 5 });
            await refresh();
        } catch (err) {
            console.error("Testimonial Save Error:", err);
            alert("Error saving story: " + (err.message || err));
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        setFormData({
            name: item.name || '',
            role: item.role || '',
            content: item.content || '',
            avatar: item.avatar || '',
            rating: item.rating || 5
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setEditingItem(null);
        setFormData({ name: '', role: '', content: '', avatar: '', rating: 5 });
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure you want to permanently remove this sacred testimonial?")) return;
        try {
            await adminApi.deleteTestimonial(id);
            await refresh();
        } catch (err) {
            alert("Error deleting testimonial: " + (err.message || err));
        }
    };

    const filtered = (testimonials || []).filter(t => 
        (t.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (t.role?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (t.content?.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const fiveStarCount = (testimonials || []).filter(t => t.rating === 5).length;
    const avgRating = testimonials?.length 
        ? (testimonials.reduce((acc, t) => acc + (t.rating || 5), 0) / testimonials.length).toFixed(1)
        : "5.0";

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Header / Metric Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
                <div style={{ padding: '1.5rem', borderRadius: '18px', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                    <div style={{ fontSize: '2.5rem' }}>💬</div>
                    <div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--maroon)' }}>{testimonials?.length || 0}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--sandalwood)', fontWeight: '600', textTransform: 'uppercase' }}>Total Sacred Stories</div>
                    </div>
                </div>

                <div style={{ padding: '1.5rem', borderRadius: '18px', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                    <div style={{ fontSize: '2.5rem' }}>⭐</div>
                    <div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--gold)' }}>{fiveStarCount}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--sandalwood)', fontWeight: '600', textTransform: 'uppercase' }}>5-Star Ratings</div>
                    </div>
                </div>

                <div style={{ padding: '1.5rem', borderRadius: '18px', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                    <div style={{ fontSize: '2.5rem' }}>✨</div>
                    <div>
                        <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--saffron)' }}>{avgRating} / 5.0</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--sandalwood)', fontWeight: '600', textTransform: 'uppercase' }}>Average Rating</div>
                    </div>
                </div>
            </div>

            {/* Main Operations Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(380px, 1.6fr)', gap: '2.5rem', alignItems: 'start' }}>
                {/* Form Card */}
                <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px', border: '1.5px solid var(--border)', position: 'sticky', top: '160px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <div>
                            <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.1rem', color: 'var(--saffron)' }}>
                                {editingItem ? "Update Story" : "Curate Direct"}
                            </span>
                            <h3 style={{ color: 'var(--maroon)', fontSize: '1.4rem', fontWeight: '700', marginTop: '0.2rem' }}>
                                {editingItem ? "Edit Sacred Story" : "Manifest Sacred Story"}
                            </h3>
                        </div>
                        {editingItem && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                style={{
                                    padding: '6px 14px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: 'transparent',
                                    color: 'var(--sandalwood)',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem',
                                    fontWeight: '600'
                                }}
                            >
                                Cancel Edit
                            </button>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                        <div>
                            <label style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--sandalwood)', display: 'block', marginBottom: '0.4rem' }}>
                                Author Full Name *
                            </label>
                            <input
                                placeholder="e.g. Radheshyam Das or Priya Sharma"
                                required
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                style={inputStyle}
                            />
                        </div>

                        <div>
                            <label style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--sandalwood)', display: 'block', marginBottom: '0.4rem' }}>
                                Spiritual Role / Subtitle *
                            </label>
                            <input
                                placeholder="e.g. Gita Practitioner, Bhakti Disciple"
                                required
                                value={formData.role}
                                onChange={e => setFormData({ ...formData, role: e.target.value })}
                                style={inputStyle}
                            />
                        </div>

                        <div>
                            <label style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--sandalwood)', display: 'block', marginBottom: '0.4rem' }}>
                                Rating (1 - 5 Stars)
                            </label>
                            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                                {[1, 2, 3, 4, 5].map(star => (
                                    <button
                                        type="button"
                                        key={star}
                                        onClick={() => setFormData({ ...formData, rating: star })}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            fontSize: '1.8rem',
                                            cursor: 'pointer',
                                            color: star <= formData.rating ? 'var(--gold)' : 'var(--border)',
                                            padding: 0
                                        }}
                                    >
                                        ★
                                    </button>
                                ))}
                                <span style={{ marginLeft: '0.5rem', fontWeight: '700', fontSize: '0.9rem', color: 'var(--foreground)' }}>
                                    {formData.rating} Stars
                                </span>
                            </div>
                        </div>

                        <div>
                            <label style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--sandalwood)', display: 'block', marginBottom: '0.4rem' }}>
                                Avatar Image URL (Optional)
                            </label>
                            <input
                                placeholder="https://example.com/portrait.jpg (or leave blank for seed avatar)"
                                value={formData.avatar}
                                onChange={e => setFormData({ ...formData, avatar: e.target.value })}
                                style={inputStyle}
                            />
                            {formData.avatar && <ImagePreview url={formData.avatar} label="Author Portrait" />}
                        </div>

                        <div>
                            <label style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--sandalwood)', display: 'block', marginBottom: '0.4rem' }}>
                                Story / Transformation Experience *
                            </label>
                            <textarea
                                placeholder="How this soul was transformed by Vedic wisdom, courses, and guidance..."
                                required
                                value={formData.content}
                                onChange={e => setFormData({ ...formData, content: e.target.value })}
                                style={{ ...inputStyle, minHeight: '120px', resize: 'vertical', lineHeight: '1.6' }}
                            />
                        </div>

                        <Button type="submit" variant="primary" disabled={loading} style={{ padding: '1rem', marginTop: '0.5rem' }}>
                            {loading ? "Preserving Story..." : editingItem ? "Update Sacred Story" : "Manifest Sacred Story"}
                        </Button>
                    </form>
                </div>

                {/* List Card */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {/* Search & Count Bar */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <input
                            type="text"
                            placeholder="Search stories by name, role, or keywords..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            style={{ ...inputStyle, flex: 1, minWidth: '260px', padding: '0.85rem 1.2rem' }}
                        />
                        <span style={{ fontSize: '0.85rem', color: 'var(--sandalwood)', fontWeight: '700' }}>
                            Showing {filtered.length} of {testimonials.length}
                        </span>
                    </div>

                    {filtered.length === 0 ? (
                        <div style={{ padding: '3.5rem 2rem', textAlign: 'center', backgroundColor: 'var(--card-bg)', borderRadius: '24px', border: '1.5px dashed var(--border)' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '0.8rem' }}>🕊️</div>
                            <h4 style={{ fontSize: '1.2rem', color: 'var(--foreground)', fontWeight: '700', marginBottom: '0.4rem' }}>
                                {searchQuery ? "No matching stories found" : "No Voices of Transformation yet"}
                            </h4>
                            <p style={{ color: 'var(--sandalwood)', fontSize: '0.9rem', maxWidth: '380px', margin: '0 auto' }}>
                                {searchQuery ? "Try searching with a different name or keyword." : "Manifest the first sacred story using the curator form on the left."}
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '1.2rem' }}>
                            {filtered.map(item => (
                                <motion.div
                                    key={item.id}
                                    whileHover={{ y: -2 }}
                                    style={{
                                        backgroundColor: 'var(--card-bg)',
                                        padding: '1.8rem',
                                        borderRadius: '20px',
                                        border: '1px solid var(--border)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '1rem',
                                        boxShadow: '0 8px 24px rgba(0,0,0,0.03)'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <img
                                                src={item.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name}`}
                                                alt={item.name}
                                                style={{ width: '48px', height: '48px', borderRadius: '50%', border: '2px solid var(--saffron)', objectFit: 'cover' }}
                                                referrerPolicy="no-referrer"
                                            />
                                            <div>
                                                <h4 style={{ fontSize: '1.1rem', color: 'var(--foreground)', fontWeight: '700', marginBottom: '0.1rem' }}>{item.name}</h4>
                                                <p style={{ fontSize: '0.8rem', color: 'var(--sandalwood)', fontWeight: '600' }}>{item.role}</p>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <button
                                                onClick={() => handleEdit(item)}
                                                style={{
                                                    padding: '6px 12px',
                                                    borderRadius: '8px',
                                                    border: '1px solid var(--border)',
                                                    backgroundColor: 'transparent',
                                                    color: 'var(--foreground)',
                                                    cursor: 'pointer',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '600'
                                                }}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(item.id)}
                                                style={{
                                                    padding: '6px 12px',
                                                    borderRadius: '8px',
                                                    border: '1px solid #ef4444',
                                                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                                                    color: '#ef4444',
                                                    cursor: 'pointer',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '600'
                                                }}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>

                                    {/* Star Rating */}
                                    <div style={{ color: 'var(--gold)', letterSpacing: '2px', fontSize: '1rem' }}>
                                        {"★".repeat(item.rating || 5)}
                                        {"☆".repeat(5 - (item.rating || 5))}
                                    </div>

                                    {/* Quote Text */}
                                    <p style={{ fontSize: '0.95rem', lineHeight: '1.7', color: 'var(--foreground)', opacity: 0.9, fontStyle: 'italic' }}>
                                        &ldquo;{item.content}&rdquo;
                                    </p>

                                    {item.created_at && (
                                        <div style={{ fontSize: '0.75rem', color: 'var(--sandalwood)', opacity: 0.7, borderTop: '1px solid var(--border)', paddingTop: '0.6rem' }}>
                                            Manifested on {new Date(item.created_at).toLocaleDateString()}
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}


