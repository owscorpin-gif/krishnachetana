"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function LessonSidebar({ course, lessons, progress = {} }) {
    const { slug, lessonId } = useParams();

    const getStatusIcon = (lesson, index) => {
        const prog = progress[lesson.id];
        const isCompleted = prog?.is_completed;
        const isCurrent = lesson.id === lessonId;

        if (isCompleted) return "✅";
        if (isCurrent) return "▶️";

        // Locked logic for progressive mode
        if (course.unlock_mode === "progressive") {
            if (index === 0) return "🔓";
            const prevLesson = lessons[index - 1];
            const prevProg = progress[prevLesson.id];

            const isPrevCompleted = prevProg?.is_completed;
            const isPrevQuizPassed = prevLesson.quiz_required ? prevProg?.quizPassed : true;

            if (isPrevCompleted && isPrevQuizPassed) return "🔓";
            return "🔒";
        }

        return "🔓";
    };

    const isLocked = (lesson, index) => {
        if (course.unlock_mode !== "progressive") return false;
        if (index === 0) return false;
        const prevLesson = lessons[index - 1];
        const prevProg = progress[prevLesson.id];

        const isPrevCompleted = prevProg?.is_completed;
        const isPrevQuizPassed = prevLesson.quiz_required ? prevProg?.quizPassed : true;

        return !(isPrevCompleted && isPrevQuizPassed);
    };

    return (
        <aside style={{
            width: '320px',
            height: 'calc(100vh - var(--nav-height))',
            position: 'sticky',
            top: 'var(--nav-height)',
            backgroundColor: 'var(--card-bg)',
            borderLeft: '1px solid var(--border)',
            overflowY: 'auto',
            padding: '1.5rem 0'
        }}>
            <div style={{ padding: '0 1.5rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.25rem' }}>{course.title}</h3>
                <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>Progress: {Object.values(progress).filter(p => p.isCompleted).length} / {lessons.length}</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
                {lessons.map((lesson, index) => {
                    const locked = isLocked(lesson, index);
                    const current = lesson.id === lessonId;

                    return (
                        <div key={lesson.id} style={{ opacity: locked ? 0.5 : 1 }}>
                            {locked ? (
                                <div style={{
                                    padding: '1rem 1.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.75rem',
                                    cursor: 'not-allowed'
                                }}>
                                    <span>{getStatusIcon(lesson, index)}</span>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '0.9rem', fontWeight: '600' }}>{lesson.title}</div>
                                        <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>{lesson.duration}</div>
                                    </div>
                                </div>
                            ) : (
                                <Link
                                    href={`/courses/${slug}/${lesson.id}${lesson.token ? `?token=${lesson.token}` : ''}`}
                                    style={{
                                        padding: '1rem 1.5rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.75rem',
                                        backgroundColor: current ? 'var(--ivory)' : 'transparent',
                                        borderLeft: `3px solid ${current ? 'var(--saffron)' : 'transparent'}`,
                                        transition: 'all 0.2s ease',
                                        textDecoration: 'none',
                                        color: 'inherit'
                                    }}
                                >
                                    <span>{getStatusIcon(lesson, index)}</span>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '0.9rem', fontWeight: current ? '700' : '600' }}>{lesson.title}</div>
                                        <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>{lesson.duration}</div>
                                    </div>
                                </Link>
                            )}
                        </div>
                    );
                })}
            </div>
        </aside>
    );
}
