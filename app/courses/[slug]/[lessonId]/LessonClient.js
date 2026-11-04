'use client';
import { useState, useEffect } from "react";
import YouTubePlayer from "@/components/YouTubePlayer";
import LessonSidebar from "@/components/LessonSidebar";
import QuizComponent from "@/components/QuizComponent";
import Link from "next/link";
import { Button } from "@/components/Button";
import { updateLessonProgress, saveQuizResult } from "@/app/actions";

// Helper to extract YouTube ID
const getYoutubeId = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

export default function LessonClient({
    course,
    lessons,
    currentLesson,
    slug,
    lessonId,
    isAdmin,
    initialProgress = {}
}) {
    const [progress, setProgress] = useState(initialProgress);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsMounted(true);
    }, []);

    const updateProgress = async (percentage, currentTime) => {
        // Optimistic update
        const newProgress = {
            ...progress,
            [lessonId]: {
                ...progress[lessonId],
                watchPercentage: Math.max(percentage, progress[lessonId]?.watchPercentage || 0),
                lastPosition: currentTime,
                id: lessonId
            }
        };
        setProgress(newProgress);

        // Sync with server
        await updateLessonProgress(lessonId, {
            watchPercentage: percentage,
            lastPosition: currentTime
        });
    };

    const markAsComplete = async () => {
        const newProgress = {
            ...progress,
            [lessonId]: {
                ...progress[lessonId],
                isCompleted: true,
                id: lessonId
            }
        };
        setProgress(newProgress);
        await updateLessonProgress(lessonId, { isCompleted: true });
    };

    /**
     * Called by QuizComponent with the raw array of selected-option indices.
     * Passes them directly to the server action for server-side grading.
     * Returns the server's { success, score, isPassed } for the quiz to display.
     */
    const handleQuizSubmit = async (selectedAnswers) => {
        const res = await saveQuizResult(lessonId, selectedAnswers);
        if (res?.success && res.isPassed) {
            setProgress((prev) => ({
                ...prev,
                [lessonId]: {
                    ...prev[lessonId],
                    quizPassed: true,
                    isCompleted: true,
                    id: lessonId,
                },
            }));
        }
        return res; // { success, score, isPassed } — consumed by QuizComponent
    };

    const handleQuizPass = (score) => {
        // Progress was already updated optimistically in handleQuizSubmit.
        // This callback is kept for any parent-level side effects.
    };

    if (!isMounted) return null;

    const currentIndex = lessons.findIndex((l) => l.id === lessonId);
    const nextLesson = lessons[currentIndex + 1];

    // Current progress for this lesson
    const currentLessonProgress = progress[lessonId] || {};

    return (
        <main style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--background)' }}>
            <div style={{ flex: 1, padding: '2rem', maxWidth: '1200px', margin: '0 auto', paddingTop: 'calc(var(--nav-height) + 1.5rem)' }}>
                <div style={{ marginBottom: '2rem' }}>
                    <Link href={`/courses/${slug}`} style={{ fontSize: '0.9rem', color: 'var(--saffron)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                        ← Back to course overview
                    </Link>
                    <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                        {currentLesson.title}
                    </h1>
                    <p style={{ opacity: 0.7 }}>Course: {course.title}</p>
                </div>

                <YouTubePlayer
                    videoId={getYoutubeId(currentLesson.youtube_url)}
                    initialTime={currentLessonProgress.lastPosition || 0}
                    onProgress={updateProgress}
                    onComplete={markAsComplete}
                />

                <div style={{ marginTop: '3rem', backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem' }}>Lesson Description</h2>
                        {currentLessonProgress.isCompleted ? (
                            <span style={{
                                backgroundColor: '#E6F4EA',
                                color: '#1E8E3E',
                                padding: '8px 16px',
                                borderRadius: '99px',
                                fontSize: '0.9rem',
                                fontWeight: '700',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                ✅ Completed
                            </span>
                        ) : (
                            <Button variant="outline" onClick={markAsComplete}>
                                Mark as Complete
                            </Button>
                        )}
                    </div>

                    <p style={{ fontSize: '1.1rem', lineHeight: '1.8', opacity: 0.8 }}>
                        {currentLesson.description || "In this lesson, we explore the core concepts and spiritual foundations relevant to this module. Please watch the full video and engage with the materials to advance to the next stage."}
                    </p>

                    {/* Quiz Section */}
                    {currentLesson.quiz_required && !currentLessonProgress.quizPassed && currentLesson.quiz && (
                        <div style={{ marginTop: '3rem', paddingTop: '3rem', borderTop: '2px dashed var(--border)' }}>
                            {(currentLesson.quiz.is_live && !currentLesson.quiz.is_active) ? (
                                <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: 'rgba(0,0,0,0.02)', borderRadius: '24px', border: '1px solid var(--border)' }}>
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
                                    <h3 style={{ color: 'var(--maroon)', marginBottom: '0.5rem' }}>Live Test Currently Closed</h3>
                                    <p style={{ opacity: 0.6, maxWidth: '500px', margin: '0 auto' }}>This ritual evaluation is in &quot;Live Mode&quot; and is currently disabled by the system. Please wait for the facilitator to go live.</p>
                                </div>
                            ) : (
                                <>
                                    <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                                        <span style={{ color: 'var(--saffron)', fontWeight: '700', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.1em' }}>Assessment</span>
                                        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem' }}>Lesson Quiz</h2>
                                        <p style={{ opacity: 0.6 }}>Pass this quiz to unlock the next lesson.</p>
                                    </div>

                                    <div style={{ maxWidth: '700px', margin: '0 auto' }}>
                                        <QuizComponent quiz={currentLesson.quiz} onSubmit={handleQuizSubmit} onPass={handleQuizPass} onFail={() => { }} />
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
                        <div>
                            {currentIndex > 0 && (
                                <Link href={`/courses/${slug}/${lessons[currentIndex - 1].id}${lessons[currentIndex - 1].token ? `?token=${lessons[currentIndex - 1].token}` : ''}`}>
                                    <Button variant="outline">Previous Lesson</Button>
                                </Link>
                            )}
                        </div>
                        <div>
                            {nextLesson && (
                                <Link href={`/courses/${slug}/${nextLesson.id}${nextLesson.token ? `?token=${nextLesson.token}` : ''}`} style={{ pointerEvents: (currentLessonProgress.isCompleted || isAdmin) ? 'auto' : 'none' }}>
                                    <Button
                                        variant="primary"
                                        disabled={!currentLessonProgress.isCompleted && !isAdmin}
                                        style={{ opacity: (currentLessonProgress.isCompleted || isAdmin) ? 1 : 0.5 }}
                                    >
                                        Next Lesson: {nextLesson.title} →
                                    </Button>
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <LessonSidebar course={course} lessons={lessons} progress={progress} />
        </main>
    );
}
