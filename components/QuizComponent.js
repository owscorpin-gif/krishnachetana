"use client";

import { useState } from "react";
import { Button } from "./Button";

/**
 * QuizComponent
 *
 * SECURITY CHANGE: The server no longer sends `correct_index` in quiz questions
 * (the `questions` JSONB column is now protected by column-level grants and
 * only accessible via the admin/service-role client).
 *
 * The component therefore:
 *  1. Collects all answers first (one per question) without revealing whether
 *     they are correct — no per-question feedback until the full quiz is
 *     submitted.
 *  2. Calls `onSubmit(selectedAnswers)` with the raw array of 0-based indices.
 *  3. The parent (LessonClient) passes those answers to `saveQuizResult` on the
 *     server, which grades them server-side and returns { score, isPassed }.
 *  4. The completion-screen result (score, pass/fail) is rendered from the
 *     server response rather than a client-calculated value.
 *
 * Props
 * ─────
 * quiz        — { id, title, passing_score, is_active, questions: [{ question, options }] }
 *               NOTE: questions must NOT contain correct_index (server strips it).
 * onSubmit    — async (answers: number[]) => { score: number, isPassed: boolean }
 *               Called with the raw selected-option indices when the user finishes.
 * onPass      — (score) => void — called after server confirms a pass.
 * onFail      — (score) => void — called after server confirms a fail.
 */
export default function QuizComponent({ quiz, onSubmit, onPass, onFail }) {
    const questions = quiz?.questions ?? [];
    const totalQuestions = questions.length;

    // selectedAnswers[i] = chosen option index for question i, or null if unanswered.
    const [selectedAnswers, setSelectedAnswers] = useState(() =>
        Array(totalQuestions).fill(null)
    );
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [quizCompleted, setQuizCompleted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null); // { score, isPassed }
    const [submitError, setSubmitError] = useState(null);

    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = selectedAnswers[currentQuestionIndex];

    const handleOptionSelect = (index) => {
        if (quizCompleted || submitting) return;
        const updated = [...selectedAnswers];
        updated[currentQuestionIndex] = index;
        setSelectedAnswers(updated);
    };

    const handleNext = () => {
        if (currentQuestionIndex + 1 < totalQuestions) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        }
    };

    const handlePrev = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(currentQuestionIndex - 1);
        }
    };

    const allAnswered = selectedAnswers.every((a) => a !== null);

    const handleFinish = async () => {
        if (!allAnswered || submitting) return;
        setSubmitting(true);
        setSubmitError(null);
        try {
            // Submit raw answers to the server for server-side grading.
            const res = await onSubmit(selectedAnswers);
            if (!res?.success) {
                setSubmitError(res?.error ?? "Submission failed. Please try again.");
                setSubmitting(false);
                return;
            }
            setResult({ score: res.score, isPassed: res.isPassed });
            setQuizCompleted(true);
            if (res.isPassed) {
                onPass?.(res.score);
            } else {
                onFail?.(res.score);
            }
        } catch (err) {
            setSubmitError("Network error. Please try again.");
            setSubmitting(false);
        }
    };

    const restartQuiz = () => {
        setSelectedAnswers(Array(totalQuestions).fill(null));
        setCurrentQuestionIndex(0);
        setQuizCompleted(false);
        setSubmitting(false);
        setResult(null);
        setSubmitError(null);
    };

    // ── Results screen ──────────────────────────────────────────────────────
    if (quizCompleted && result) {
        const { score, isPassed } = result;
        return (
            <div style={{ textAlign: "center", padding: "2rem" }}>
                <h3 style={{ fontSize: "2rem", marginBottom: "1rem" }}>
                    {isPassed ? "🎉 Quiz Passed!" : "⚠️ Quiz Not Passed"}
                </h3>
                <p style={{ fontSize: "1.2rem", marginBottom: "2rem" }}>
                    Your Score: <strong>{score}%</strong> (Passing Score:{" "}
                    {quiz.passing_score}%)
                </p>
                {isPassed ? (
                    <p style={{ color: "#1E8E3E", fontWeight: "700" }}>
                        Excellent! You&apos;ve unlocked the next lesson.
                    </p>
                ) : (
                    <div>
                        <p style={{ color: "#D93025", marginBottom: "1.5rem" }}>
                            Don&apos;t worry, you can try again to advance.
                        </p>
                        <Button variant="outline" onClick={restartQuiz}>
                            Retry Quiz
                        </Button>
                    </div>
                )}
            </div>
        );
    }

    // ── Question screen ──────────────────────────────────────────────────────
    if (!currentQuestion) return null;

    const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

    return (
        <div style={{ padding: "1rem" }}>
            {/* Header */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "2rem",
                    fontSize: "0.9rem",
                    opacity: 0.6,
                }}
            >
                <span>
                    Question {currentQuestionIndex + 1} of {totalQuestions}
                </span>
                <span>Passing Score: {quiz.passing_score}%</span>
            </div>

            {/* Progress dots */}
            <div
                style={{
                    display: "flex",
                    gap: "6px",
                    marginBottom: "1.5rem",
                    flexWrap: "wrap",
                }}
            >
                {questions.map((_, i) => (
                    <div
                        key={i}
                        onClick={() => setCurrentQuestionIndex(i)}
                        style={{
                            width: "10px",
                            height: "10px",
                            borderRadius: "50%",
                            cursor: "pointer",
                            backgroundColor:
                                i === currentQuestionIndex
                                    ? "var(--saffron)"
                                    : selectedAnswers[i] !== null
                                    ? "var(--gold)"
                                    : "var(--border)",
                        }}
                    />
                ))}
            </div>

            {/* Question text */}
            <h3
                style={{
                    fontSize: "1.4rem",
                    marginBottom: "2rem",
                    lineHeight: "1.4",
                }}
            >
                {currentQuestion.question}
            </h3>

            {/* Options */}
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem",
                    marginBottom: "2.5rem",
                }}
            >
                {currentQuestion.options.map((option, index) => {
                    const isSelected = currentAnswer === index;
                    return (
                        <button
                            key={index}
                            onClick={() => handleOptionSelect(index)}
                            disabled={submitting}
                            style={{
                                padding: "1.2rem 1.5rem",
                                borderRadius: "12px",
                                border: `2px solid ${
                                    isSelected ? "var(--saffron)" : "var(--border)"
                                }`,
                                backgroundColor: isSelected
                                    ? "rgba(var(--saffron-rgb, 255,153,0), 0.08)"
                                    : "var(--background)",
                                textAlign: "left",
                                fontSize: "1rem",
                                cursor: submitting ? "default" : "pointer",
                                transition: "all 0.2s ease",
                                display: "flex",
                                alignItems: "center",
                                gap: "1rem",
                            }}
                        >
                            <div
                                style={{
                                    width: "20px",
                                    height: "20px",
                                    borderRadius: "50%",
                                    border: "2px solid",
                                    borderColor: isSelected
                                        ? "var(--saffron)"
                                        : "var(--border)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    flexShrink: 0,
                                }}
                            >
                                {isSelected && (
                                    <div
                                        style={{
                                            width: "10px",
                                            height: "10px",
                                            borderRadius: "50%",
                                            backgroundColor: "var(--saffron)",
                                        }}
                                    />
                                )}
                            </div>
                            {option}
                        </button>
                    );
                })}
            </div>

            {/* Error */}
            {submitError && (
                <p
                    style={{
                        color: "#D93025",
                        marginBottom: "1rem",
                        fontSize: "0.9rem",
                    }}
                >
                    {submitError}
                </p>
            )}

            {/* Navigation */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <Button
                    variant="outline"
                    onClick={handlePrev}
                    disabled={currentQuestionIndex === 0 || submitting}
                    style={{
                        opacity: currentQuestionIndex === 0 ? 0.4 : 1,
                    }}
                >
                    ← Previous
                </Button>

                {isLastQuestion ? (
                    <Button
                        variant="primary"
                        onClick={handleFinish}
                        disabled={!allAnswered || submitting}
                        style={{ opacity: !allAnswered || submitting ? 0.5 : 1 }}
                    >
                        {submitting ? "Submitting…" : "Submit Quiz"}
                    </Button>
                ) : (
                    <Button
                        variant="primary"
                        onClick={handleNext}
                        disabled={currentAnswer === null}
                        style={{ opacity: currentAnswer === null ? 0.5 : 1 }}
                    >
                        Next Question →
                    </Button>
                )}
            </div>
        </div>
    );
}
