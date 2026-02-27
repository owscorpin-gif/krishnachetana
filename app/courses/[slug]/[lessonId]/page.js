"use client";

import { use, useState, useEffect } from "react";
import YouTubePlayer from "@/components/YouTubePlayer";
import LessonSidebar from "@/components/LessonSidebar";
import QuizComponent from "@/components/QuizComponent";
import Link from "next/link";
import { Button } from "@/components/Button";
import { useAuth } from "@/components/AuthContext";
import { publicApi } from "@/lib/publicApi";

// Helper to extract YouTube ID
const getYoutubeId = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

export default function LessonPage({ params }) {
    const resolvedParams = use(params);
    const { slug, lessonId } = resolvedParams;
    const { user } = useAuth();

    const [lessonData, setLessonData] = useState(null);
    const [progress, setProgress] = useState({});
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadLesson();
        // Load progress from localStorage for now (will sync with DB later if needed)
        const storedProgress = localStorage.getItem(`progress_${slug}`);
        if (storedProgress) {
            setProgress(JSON.parse(storedProgress));
        }
    }, [slug, lessonId]);

    const loadLesson = async () => {
        setIsLoading(true);
        try {
            const data = await publicApi.getLessonByCourseAndLessonSlug(slug, lessonId);
            setLessonData(data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const updateProgress = (percentage, currentTime) => {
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
        localStorage.setItem(`progress_${slug}`, JSON.stringify(newProgress));
    };

    const markAsComplete = () => {
        const newProgress = {
            ...progress,
            [lessonId]: {
                ...progress[lessonId],
                isCompleted: true,
                id: lessonId
            }
        };
        setProgress(newProgress);
        localStorage.setItem(`progress_${slug}`, JSON.stringify(newProgress));
    };

    const handleQuizPass = (percentage) => {
        const newProgress = {
            ...progress,
            [lessonId]: {
                ...progress[lessonId],
                quizPassed: true,
                isCompleted: true, // Auto-mark as complete if quiz is passed
                id: lessonId
            }
        };
        setProgress(newProgress);
        localStorage.setItem(`progress_${slug}`, JSON.stringify(newProgress));
    };

    if (isLoading) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <p>Loading lesson content...</p>
            </div>
        );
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
    const currentIndex = lessons.findIndex((l) => l.id === lessonId);
    const nextLesson = lessons[currentIndex + 1];

    // Security Check: Lock logic for progressive mode
    const isLocked = course.unlock_mode === "progressive" &&
        currentIndex > 0 &&
        !progress[lessons[currentIndex - 1].id]?.isCompleted;

    if (isLocked) {
        return (
            <div className="container" style={{ paddingTop: '150px', textAlign: 'center' }}>
                <h2>🔒 This lesson is locked</h2>
                <p>Please complete the previous lesson first.</p>
                <Link href={`/courses/${slug}/${lessons[currentIndex - 1].id}`}>
                    <Button variant="outline" style={{ marginTop: '1rem' }}>Go to previous lesson</Button>
                </Link>
            </div>
        );
    }

    return (
        <main style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--background)' }}>
            <div style={{ flex: 1, padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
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
                    initialTime={progress[lessonId]?.lastPosition || 0}
                    onProgress={updateProgress}
                    onComplete={markAsComplete}
                />

                <div style={{ marginTop: '3rem', backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '24px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem' }}>Lesson Description</h2>
                        {progress[lessonId]?.isCompleted ? (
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
                    {currentLesson.quiz_required && !progress[lessonId]?.quizPassed && currentLesson.quiz && (
                        <div style={{ marginTop: '3rem', paddingTop: '3rem', borderTop: '2px dashed var(--border)' }}>
                            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                                <span style={{ color: 'var(--saffron)', fontWeight: '700', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.1em' }}>Assessment</span>
                                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem' }}>Lesson Quiz</h2>
                                <p style={{ opacity: 0.6 }}>Pass this quiz to unlock the next lesson.</p>
                            </div>

                            <div style={{ maxWidth: '700px', margin: '0 auto' }}>
                                <QuizComponent quiz={currentLesson.quiz} onPass={handleQuizPass} onFail={() => { }} />
                            </div>
                        </div>
                    )}

                    <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
                        <div>
                            {currentIndex > 0 && (
                                <Link href={`/courses/${slug}/${lessons[currentIndex - 1].id}`}>
                                    <Button variant="outline">Previous Lesson</Button>
                                </Link>
                            )}
                        </div>
                        <div>
                            {nextLesson && (
                                <Link href={`/courses/${slug}/${nextLesson.id}`} style={{ pointerEvents: progress[lessonId]?.isCompleted ? 'auto' : 'none' }}>
                                    <Button
                                        variant="primary"
                                        disabled={!progress[lessonId]?.isCompleted}
                                        style={{ opacity: progress[lessonId]?.isCompleted ? 1 : 0.5 }}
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
