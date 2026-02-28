"use client";

import { useAuth } from "@/components/AuthContext";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/Button";
import SectionHeading from "@/components/SectionHeading";
import { adminApi } from "@/lib/adminApi";

export default function AdminDashboardPage() {
    const { user, isAdmin, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState("overview");
    const [isLoading, setIsLoading] = useState(false);
    const [data, setData] = useState({
        categories: [],
        courses: [],
        lessons: [],
        stats: { students: 0, courses: 0, lessons: 0 }
    });

    // Protection
    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push("/admin/login");
        }
    }, [isAdmin, authLoading, router]);

    // Data Fetching
    useEffect(() => {
        if (isAdmin) {
            loadInitialData();
        }
    }, [isAdmin]);

    const loadInitialData = async () => {
        setIsLoading(true);
        try {
            const [categories, courses, stats] = await Promise.all([
                adminApi.getCategories(),
                adminApi.getCourses(),
                adminApi.getStats()
            ]);
            setData(prev => ({ ...prev, categories, courses, stats }));
        } catch (err) {
            console.error("Error loading data:", err);
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading) {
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

    const tabs = [
        { id: "overview", label: "Overview", icon: "📊" },
        { id: "categories", label: "Categories", icon: "📁" },
        { id: "courses", label: "Courses", icon: "📚" },
        { id: "lessons", label: "Lessons", icon: "🎬" },
        { id: "quizzes", label: "Quizzes", icon: "🧠" }
    ];

    return (
        <main className="section-padding" style={{ minHeight: '100vh', paddingTop: '120px', backgroundColor: 'var(--background)' }}>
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
                        {activeTab === "courses" && <CoursesSection courses={data.courses} categories={data.categories} refresh={loadInitialData} />}
                        {activeTab === "lessons" && <LessonsSection courses={data.courses} refresh={loadInitialData} />}
                        {activeTab === "quizzes" && <QuizzesSection courses={data.courses} />}
                    </motion.div>
                </AnimatePresence>
            </div>
        </main>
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

function CategoriesSection({ categories, refresh }) {
    const [newItem, setNewItem] = useState({ name: '', slug: '', description: '', icon: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createCategory(newItem);
            setNewItem({ name: '', slug: '', description: '', icon: '' });
            refresh();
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
            refresh();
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
                    <input
                        placeholder="Icon (Emoji)"
                        value={newItem.icon}
                        onChange={e => setNewItem({ ...newItem, icon: e.target.value })}
                        style={inputStyle}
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
                            <th>Icon</th>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {categories.map(cat => (
                            <tr key={cat.id} style={tableRowStyle}>
                                <td style={{ fontSize: '1.5rem' }}>{cat.icon}</td>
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

function CoursesSection({ courses, categories, refresh }) {
    const [newItem, setNewItem] = useState({
        title: '', slug: '', category_id: '', course_type: 'free', unlock_mode: 'open',
        teacher: '', price: 'Free', image_url: '', description: ''
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminApi.createCourse(newItem);
            setNewItem({
                title: '', slug: '', category_id: '', course_type: 'free', unlock_mode: 'open',
                teacher: '', price: 'Free', image_url: '', description: ''
            });
            refresh();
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
            refresh();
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
                        <input
                            placeholder="Teacher Name"
                            value={newItem.teacher}
                            onChange={e => setNewItem({ ...newItem, teacher: e.target.value })}
                            style={inputStyle}
                        />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                        <div style={{ display: 'flex', gap: '1rem' }}>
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
                        <input
                            placeholder="Image URL (Unsplash/Imgur)"
                            value={newItem.image_url}
                            onChange={e => setNewItem({ ...newItem, image_url: e.target.value })}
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
                        <th>Course</th>
                        <th>Category</th>
                        <th>Type</th>
                        <th>Mode</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {courses.map(course => (
                        <tr key={course.id} style={tableRowStyle}>
                            <td style={{ fontWeight: '700' }}>{course.title}</td>
                            <td>{course.categories?.name || 'N/A'}</td>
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

function LessonsSection({ courses, refresh }) {
    const [selectedCourse, setSelectedCourse] = useState("");
    const [lessons, setLessons] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newItem, setNewItem] = useState({ title: '', slug: '', youtube_url: '', order_index: '', is_free_preview: false, quiz_required: false });

    useEffect(() => {
        if (selectedCourse) loadLessons();
    }, [selectedCourse]);

    const loadLessons = async () => {
        try {
            const data = await adminApi.getLessons(selectedCourse);
            setLessons(data);
            setNewItem(prev => ({ ...prev, order_index: data.length + 1 }));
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
            <select
                style={{ ...inputStyle, width: '300px' }}
                value={selectedCourse}
                onChange={e => setSelectedCourse(e.target.value)}
            >
                <option value="">Select Course to Manage Lessons</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>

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
                            {lessons.map(lesson => (
                                <tr key={lesson.id} style={tableRowStyle}>
                                    <td style={{ opacity: 0.5 }}>{lesson.order_index}</td>
                                    <td style={{ fontWeight: '600' }}>{lesson.title}</td>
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
    const [quiz, setQuiz] = useState({ questions: [], passing_score: 80 });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (selectedCourse) {
            adminApi.getLessons(selectedCourse).then(setLessons);
        }
    }, [selectedCourse]);

    useEffect(() => {
        if (selectedLesson) {
            adminApi.getQuiz(selectedLesson).then(data => {
                if (data) setQuiz(data);
                else setQuiz({ lesson_id: selectedLesson, questions: [], passing_score: 80 });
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

    const handleSave = async () => {
        setLoading(true);
        try {
            await adminApi.saveQuiz(quiz);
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <h3 style={{ color: 'var(--maroon)' }}>Experience Check (Quiz)</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span>Passing Score %:</span>
                            <input type="number" value={quiz.passing_score} onChange={e => setQuiz({ ...quiz, passing_score: e.target.value })} style={{ ...inputStyle, width: '80px' }} />
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        {quiz.questions.map((q, qIdx) => (
                            <div key={qIdx} style={{ padding: '1.5rem', border: '1px solid var(--border)', borderRadius: '16px', backgroundColor: 'var(--background)' }}>
                                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                                    <span style={{ fontWeight: '800', opacity: 0.4 }}>Q{qIdx + 1}</span>
                                    <input
                                        placeholder="Question text?"
                                        value={q.question}
                                        onChange={e => updateQuestion(qIdx, { question: e.target.value })}
                                        style={{ ...inputStyle, border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, paddingLeft: 0 }}
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginLeft: '2.5rem' }}>
                                    {q.options.map((opt, oIdx) => (
                                        <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <input
                                                type="radio"
                                                name={`q-${qIdx}`}
                                                checked={q.correct_index === oIdx}
                                                onChange={() => updateQuestion(qIdx, { correct_index: oIdx })}
                                            />
                                            <input
                                                placeholder={`Option ${oIdx + 1}`}
                                                value={opt}
                                                onChange={e => {
                                                    const newOpts = [...q.options];
                                                    newOpts[oIdx] = e.target.value;
                                                    updateQuestion(qIdx, { options: newOpts });
                                                }}
                                                style={{ ...inputStyle, fontSize: '0.85rem' }}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div style={{ marginTop: '1rem', marginLeft: '2.5rem' }}>
                                    <input
                                        placeholder="Explanation for correct answer..."
                                        value={q.explanation}
                                        onChange={e => updateQuestion(qIdx, { explanation: e.target.value })}
                                        style={{ ...inputStyle, fontSize: '0.85rem', opacity: 0.7 }}
                                    />
                                </div>
                            </div>
                        ))}

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                            <Button variant="outline" onClick={addQuestion}>+ Add Question</Button>
                            <Button onClick={handleSave} disabled={loading}>{loading ? "Saving..." : "Save Wisdom Check"}</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// --- STYLES ---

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
