import { createClient } from "@/lib/supabase/server";
import { publicApi } from "@/lib/publicApi";
import { Button } from "@/components/Button";
import Link from "next/link";
import { generateLessonToken } from "@/lib/security";
import { redirect } from "next/navigation";
import { formatImageUrl, DEFAULT_FALLBACK_IMAGE, formatDriveUrl } from "@/lib/utils";
import { enrollInCourseAction } from "@/app/course_actions";
import FallbackImage from "@/components/FallbackImage";

const LessonLink = ({ lesson, index, course, isEnrolled, isAdmin }) => (
    <Link
        href={`/courses/${course.slug}/${lesson.id}${lesson.token ? `?token=${lesson.token}` : ''}`}
        style={{ textDecoration: 'none' }}
    >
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
            <span style={{ fontWeight: '600', color: 'var(--foreground)' }}>Lesson {index}: {lesson.title}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '0.8rem', opacity: 0.5, color: 'var(--foreground)' }}>Video</span>
                {lesson.is_free_preview ? (
                    <span style={{ fontSize: '0.75rem', backgroundColor: 'var(--saffron-light)', color: 'var(--maroon)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>FREE PREVIEW</span>
                ) : (
                    <span style={{ opacity: 0.5 }}>{!isEnrolled && !isAdmin ? '🔒' : '✅'}</span>
                )}
            </div>
        </div>
    </Link>
);

export default async function CourseDetail({ params }) {
    const { slug } = await params;
    const supabase = await createClient();

    // 1. Fetch Session & Profile
    let user = null;
    let profile = null;
    let enrollments = [];
    let course = null;

    try {
        const { data: userData } = await supabase.auth.getUser();
        user = userData?.user;

        if (user) {
            const { data: profileData } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .single();
            profile = profileData;

            const { data: enrollData } = await supabase
                .from('enrollments')
                .select('course_id')
                .eq('user_id', user.id)
                .eq('status', 'active');
            enrollments = enrollData || [];
        }

        // 2. Fetch Course Data
        course = await publicApi.getCourseBySlug(slug, supabase);
    } catch (err) {
        console.error("CourseDetail Unexpected Error:", err.message || err);
    }

    if (!course) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2 style={{ color: 'var(--maroon)', marginBottom: '1rem' }}>Course Not Found</h2>
                <p style={{ marginBottom: '2rem', opacity: 0.7 }}>The course you are looking for may have been removed or moved.</p>
                <Link href="/courses" style={{ color: 'var(--saffron)', fontWeight: '700', textDecoration: 'underline' }}>
                    Explore Other Courses
                </Link>
            </div>
        );
    }

    const isAdmin = profile?.role === 'admin';
    const isGuest = !user;
    const isEnrolledIn = (courseId) => enrollments.some(e => e.course_id === courseId);

    const isEnrolled = isEnrolledIn(course.id);
    const isFree = course.price === "Free" || !course.price || course.price === "0";

    // 3. Generate tokens for each lesson if user is logged in
    const lessonsWithTokens = await Promise.all((course.lessons || []).map(async (lesson) => {
        let token = null;
        if (user) {
            token = await generateLessonToken(user.id, lesson.id);
        }
        return { ...lesson, token };
    }));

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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                        {course.books && course.books.length > 0 ? (
                            course.books.map((book) => {
                                const bookLessons = lessonsWithTokens.filter(l => l.book_id === book.id);
                                if (bookLessons.length === 0) return null;

                                return (
                                    <div key={book.id}>
                                        <div style={{ 
                                            display: 'flex', 
                                            justifyContent: 'space-between', 
                                            alignItems: 'baseline',
                                            borderBottom: '2px solid var(--saffron-light)',
                                            paddingBottom: '0.8rem',
                                            marginBottom: '1.2rem'
                                        }}>
                                            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--maroon)' }}>
                                                {book.title}
                                            </h3>
                                            {book.google_drive_url && (
                                                <a 
                                                    href={formatDriveUrl(book.google_drive_url)} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    style={{ fontSize: '0.85rem', color: 'var(--saffron)', fontWeight: '700', textDecoration: 'none' }}
                                                >
                                                    📂 Study Material Link
                                                </a>
                                            )}
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            {bookLessons.map((lesson, i) => (
                                                <LessonLink key={lesson.id} lesson={lesson} index={lesson.order_index || i + 1} course={course} isEnrolled={isEnrolled} isAdmin={isAdmin} />
                                            ))}
                                        </div>
                                    </div>
                                );
                            })
                        ) : null}

                        {/* Unassigned Lessons Fallback */}
                        {lessonsWithTokens.filter(l => !l.book_id).length > 0 && (
                            <div>
                                {(course.books?.length > 0) && <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--maroon)', borderBottom: '2px solid var(--saffron-light)', paddingBottom: '0.8rem', marginBottom: '1.2rem' }}>General Lessons</h3>}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {lessonsWithTokens.filter(l => !l.book_id).map((lesson, i) => (
                                        <LessonLink key={lesson.id} lesson={lesson} index={lesson.order_index || i + 1} course={course} isEnrolled={isEnrolled} isAdmin={isAdmin} />
                                    ))}
                                </div>
                            </div>
                        )}

                        {lessonsWithTokens.length === 0 && (
                            <p style={{ opacity: 0.6 }}>Curriculum details coming soon...</p>
                        )}
                        
                        {!isEnrolled && !isAdmin && (
                            <div style={{ 
                                marginTop: '1.5rem', 
                                padding: '1.5rem', 
                                backgroundColor: 'var(--saffron-light)', 
                                border: '1px solid var(--gold)', 
                                borderRadius: '12px',
                                textAlign: 'center'
                            }}>
                                <p style={{ margin: 0, fontWeight: '600', color: 'var(--maroon)' }}>
                                    {isGuest ? "Register or Login to unlock full access to all lessons!" : "Enroll now to unlock the full sacred curriculum!"}
                                </p>
                            </div>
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
                            aspectRatio: '16/9',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            marginBottom: '1.5rem',
                            backgroundColor: 'var(--background)'
                        }}>
                            <FallbackImage 
                                src={course.image_url} 
                                alt={course.title} 
                                objectFit="cover"
                            />
                        </div>

                        <h3 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1.5rem' }}>
                            {course.price || 'Free'}
                        </h3>

                        {isGuest ? (
                            <Link href="/login">
                                <Button variant="primary" style={{ width: '100%', marginBottom: '1rem' }}>
                                    Login to Enroll
                                </Button>
                            </Link>
                        ) : isEnrolled || isAdmin ? (
                            <Link href={lessonsWithTokens.length > 0 ? `/courses/${course.slug}/${lessonsWithTokens[0].id}${lessonsWithTokens[0].token ? `?token=${lessonsWithTokens[0].token}` : ''}` : '#'}>
                                <Button variant="primary" style={{ width: '100%', marginBottom: '1rem' }}>
                                    Start Learning
                                </Button>
                            </Link>
                        ) : (
                            <form action={enrollInCourseAction}>
                                <input type="hidden" name="courseId" value={course.id} />
                                <input type="hidden" name="slug" value={course.slug} />
                                <Button variant="primary" type="submit" style={{ width: '100%', marginBottom: '1rem' }}>
                                    {isFree ? "Enroll for Free" : "Enroll Now"}
                                </Button>
                            </form>
                        )}

                        <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '2rem' }}>
                            {isFree ? "Instant access to all lessons" : "30-Day Money-Back Guarantee"}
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
