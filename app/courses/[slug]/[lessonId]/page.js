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
    const { data: { user } } = await supabase.auth.getUser();

    let profile = null;
    let enrollments = [];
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

    const isAdmin = profile?.role === 'admin';
    const isGuest = !user;
    const isEnrolledIn = (courseId) => enrollments.some(e => e.course_id === courseId);

    // 2. Fetch Lesson Data
    let lessonData = null;
    try {
        lessonData = await publicApi.getLessonByCourseAndLessonSlug(slug, lessonId);
    } catch (err) {
        console.error(err);
    }

    if (!lessonData || !lessonData.currentLesson) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2>Lesson not found</h2>
                <Link href="/courses" style={{ color: 'var(--saffron)' }}>Back to courses</Link>
            </div>
        );
    }

    const { course, lessons, currentLesson } = lessonData;
    const isEnrolled = isEnrolledIn(course.id);

    // 3. SERVER-SIDE PROGRESS & SECURITY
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
    const initialProgress = {};
    (progressData || []).forEach(p => {
        const qr = (qResults || []).find(q => q.lesson_id === p.lesson_id);
        initialProgress[p.lesson_id] = {
            ...p,
            quizPassed: qr?.is_passed || false,
            score: qr?.score || 0
        };
    });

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
