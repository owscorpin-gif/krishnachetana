import { createClient } from "@/lib/supabase/server";
import { publicApi } from "@/lib/publicApi";
import { verifyLessonToken, generateLessonToken } from "@/lib/security";
import LessonClient from "./LessonClient";
import Link from "next/link";
import { Button } from "@/components/Button";
import { redirect } from "next/navigation";

export default async function LessonPage({ params, searchParams }) {
    const { slug, lessonId } = await params;
    const { token } = await searchParams;
    const supabase = await createClient();

    // 1. Fetch Session & Profile
    let user = null;
    let profile = null;
    let enrollments = [];
    let lessonData = null;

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

        // 2. Fetch Lesson Data
        lessonData = await publicApi.getLessonByCourseAndLessonSlug(slug, lessonId, supabase);
    } catch (err) {
        console.error("LessonPage Unexpected Error:", err.message || err);
    }

    if (!lessonData || !lessonData.currentLesson) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2 style={{ color: 'var(--maroon)', marginBottom: '1rem' }}>Lesson Not Found</h2>
                <p style={{ marginBottom: '2rem', opacity: 0.7 }}>This lesson may have been moved or is no longer available.</p>
                <Link href="/courses" style={{ color: 'var(--saffron)', fontWeight: '700' }}>
                    Back to Courses
                </Link>
            </div>
        );
    }

    const { course, lessons, currentLesson } = lessonData;

    const isAdmin = profile?.role === 'admin';
    const isGuest = !user;
    const isEnrolledIn = (courseId) => enrollments.some(e => e.course_id === courseId);
    const isEnrolled = isEnrolledIn(course.id);

    // 3. SERVER-SIDE PROGRESS & SECURITY
    const initialProgress = {};

    if (user) {
        // 3a. Fetch all user progress for this course
        const { data: progressData } = await supabase
            .from('user_progress')
            .select('*, lessons!inner(course_id)')
            .eq('user_id', user.id)
            .eq('lessons.course_id', course.id);

        const { data: qResults } = await supabase
            .from('quiz_results')
            .select('*')
            .eq('user_id', user.id);

        // Map progress to local object format { [lessonId]: { ... } }
        (progressData || []).forEach(p => {
            const qr = (qResults || []).find(q => q.lesson_id === p.lesson_id);
            initialProgress[p.lesson_id] = {
                ...p,
                quizPassed: qr?.is_passed || false,
                score: qr?.score || 0
            };
        });
    }

    // 3b. SERVER-SIDE PROGRESSION VALIDATION (Anti-Bypass)
    const currentIndex = lessons.findIndex((l) => l.id === lessonId);
    if (!isAdmin && course.unlock_mode === 'progressive' && currentIndex > 0) {
        const prevLesson = lessons[currentIndex - 1];
        const prevProg = initialProgress[prevLesson.id];

        const isPrevCompleted = prevProg?.is_completed;
        const isPrevQuizPassed = prevLesson.quiz_required ? (prevProg?.quizPassed) : true;

        if (!isPrevCompleted || !isPrevQuizPassed) {
            // Redirect to the previous lesson that needs completion
            redirect(`/courses/${slug}/${prevLesson.id}?error=locked_by_progression`);
        }
    }

    // 4. SERVER-SIDE TOKEN VALIDATION (Anti-Sharing)
    // Only required if NOT a free preview or if logged in (strict mode)
    if (!currentLesson.is_free_preview || !isGuest) {
        const isValid = await verifyLessonToken(token, user?.id, lessonId);

        if (!isValid && !isAdmin) {
            // Redirect back to course overview to get a fresh token
            redirect(`/courses/${slug}?error=invalid_token`);
        }
    }

    // 5. RBAC Security Check (already validated by middleware/token, but good to be explicit)
    const hasAccess = isAdmin || currentLesson.is_free_preview || isEnrolled;

    if (isGuest && !currentLesson.is_free_preview) {
        redirect(`/login?redirect=/courses/${slug}/${lessonId}`);
    }

    if (!hasAccess) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '1.5rem' }}>🔒 Enrollment Required</h2>
                <p style={{ marginBottom: '2rem', opacity: 0.8 }}>You must be enrolled in this course to view this lesson.</p>
                <Link href={`/courses/${course.slug}`}>
                    <Button variant="primary">Go to Course Overview</Button>
                </Link>
            </div>
        );
    }

    // 6. Generate tokens for ALL lessons in the course for the sidebar
    const lessonsWithTokens = await Promise.all((lessons || []).map(async (l) => {
        let lToken = null;
        if (user) {
            lToken = await generateLessonToken(user.id, l.id);
        }
        return { ...l, token: lToken };
    }));

    return (
        <LessonClient
            course={course}
            lessons={lessonsWithTokens}
            currentLesson={currentLesson}
            slug={slug}
            lessonId={lessonId}
            isAdmin={isAdmin}
            initialProgress={initialProgress}
        />
    );
}
