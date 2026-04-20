"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

const SidebarItem = ({ lesson, index, locked, current, slug, getStatusIcon }) => {
    if (locked) {
        return (
            <div style={{
                padding: '1rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                cursor: 'not-allowed',
                opacity: 0.5
            }}>
                <span>{getStatusIcon(lesson, index)}</span>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: '600' }}>{lesson.title}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>{lesson.duration}</div>
                </div>
            </div>
        );
    }

    return (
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
    );
};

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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '1rem 0' }}>
                {course.books && course.books.length > 0 ? (
                    course.books.map((book) => {
                        const bookLessons = lessons.filter(l => l.book_id === book.id);
                        if (bookLessons.length === 0) return null;

                        return (
                            <div key={book.id}>
                                <div style={{ 
                                    padding: '0 1.5rem 0.5rem', 
                                    fontSize: '0.75rem', 
                                    fontWeight: '800', 
                                    textTransform: 'uppercase', 
                                    color: 'var(--maroon)',
                                    letterSpacing: '0.05em',
                                    opacity: 0.8
                                }}>
                                    📖 {book.title}
                                </div>
                                {bookLessons.map((lesson) => {
                                    const index = lessons.findIndex(l => l.id === lesson.id);
                                    const locked = isLocked(lesson, index);
                                    const current = lesson.id === lessonId;

                                    return (
                                        <SidebarItem 
                                            key={lesson.id} 
                                            lesson={lesson} 
                                            index={index} 
                                            locked={locked} 
                                            current={current} 
                                            slug={slug} 
                                            getStatusIcon={getStatusIcon} 
                                        />
                                    );
                                })}
                            </div>
                        );
                    })
                ) : null}

                {/* Unassigned Lessons */}
                {lessons.filter(l => !l.book_id).length > 0 && (
                    <div>
                        {(course.books?.length > 0) && (
                            <div style={{ padding: '0 1.5rem 0.5rem', fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--maroon)', opacity: 0.8 }}>
                                📜 General Lessons
                            </div>
                        )}
                        {lessons.filter(l => !l.book_id).map((lesson) => {
                            const index = lessons.findIndex(l => l.id === lesson.id);
                            const locked = isLocked(lesson, index);
                            const current = lesson.id === lessonId;

                            return (
                                <SidebarItem 
                                    key={lesson.id} 
                                    lesson={lesson} 
                                    index={index} 
                                    locked={locked} 
                                    current={current} 
                                    slug={slug} 
                                    getStatusIcon={getStatusIcon} 
                                />
                            );
                        })}
                    </div>
                )}
            </div>
        </aside>
    );
}
