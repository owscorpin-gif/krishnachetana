"use client";

import { useState } from "react";
import { Button } from "./Button";

export default function QuizComponent({ quiz, onPass, onFail }) {
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [score, setScore] = useState(0);
    const [quizCompleted, setQuizCompleted] = useState(false);

    const currentQuestion = quiz.questions[currentQuestionIndex];
    const totalQuestions = quiz.questions.length;

    const handleOptionSelect = (index) => {
        if (isSubmitted) return;
        setSelectedOption(index);
    };

    const handleSubmit = () => {
        if (selectedOption === null) return;

        const isCorrect = selectedOption === currentQuestion.correct_index;
        if (isCorrect) {
            setScore(score + 1);
        }
        setIsSubmitted(true);
    };

    const handleNext = () => {
        if (currentQuestionIndex + 1 < totalQuestions) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
            setSelectedOption(null);
            setIsSubmitted(false);
        } else {
            const finalPercentage = Math.round(((score + (selectedOption === currentQuestion.correct_index ? 1 : 0)) / totalQuestions) * 100);
            setQuizCompleted(true);
            if (finalPercentage >= quiz.passing_score) {
                onPass(finalPercentage);
            } else {
                onFail(finalPercentage);
            }
        }
    };

    const restartQuiz = () => {
        setCurrentQuestionIndex(0);
        setSelectedOption(null);
        setIsSubmitted(false);
        setScore(0);
        setQuizCompleted(false);
    };

    if (quizCompleted) {
        const finalPercentage = Math.round((score / totalQuestions) * 100);
        const passed = finalPercentage >= quiz.passing_score;

        return (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
                <h3 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                    {passed ? "🎉 Quiz Passed!" : "⚠️ Quiz Not Passed"}
                </h3>
                <p style={{ fontSize: '1.2rem', marginBottom: '2rem' }}>
                    Your Score: <strong>{finalPercentage}%</strong> (Passing Score: {quiz.passing_score}%)
                </p>
                {passed ? (
                    <p style={{ color: '#1E8E3E', fontWeight: '700' }}>Excellent! You&apos;ve unlocked the next lesson.</p>
                ) : (
                    <div>
                        <p style={{ color: '#D93025', marginBottom: '1.5rem' }}>Don&apos;t worry, you can try again to advance.</p>
                        <Button variant="outline" onClick={restartQuiz}>Retry Quiz</Button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', fontSize: '0.9rem', opacity: 0.6 }}>
                <span>Question {currentQuestionIndex + 1} of {totalQuestions}</span>
                <span>Passing Score: {quiz.passing_score}%</span>
            </div>

            <h3 style={{ fontSize: '1.4rem', marginBottom: '2rem', lineHeight: '1.4' }}>
                {currentQuestion.question}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2.5rem' }}>
                {currentQuestion.options.map((option, index) => {
                    let bgColor = 'var(--background)';
                    let borderColor = 'var(--border)';

                    if (selectedOption === index) {
                        borderColor = 'var(--saffron)';
                    }

                    if (isSubmitted) {
                        if (index === currentQuestion.correct_index) {
                            bgColor = '#E6F4EA';
                            borderColor = '#1E8E3E';
                        } else if (selectedOption === index) {
                            bgColor = '#FCE8E6';
                            borderColor = '#D93025';
                        }
                    }

                    return (
                        <button
                            key={index}
                            onClick={() => handleOptionSelect(index)}
                            disabled={isSubmitted}
                            style={{
                                padding: '1.2rem 1.5rem',
                                borderRadius: '12px',
                                border: `2px solid ${borderColor}`,
                                backgroundColor: bgColor,
                                textAlign: 'left',
                                fontSize: '1rem',
                                cursor: isSubmitted ? 'default' : 'pointer',
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '1rem'
                            }}
                        >
                            <div style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '50%',
                                border: '2px solid var(--border)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderColor: selectedOption === index ? 'var(--saffron)' : 'var(--border)'
                            }}>
                                {selectedOption === index && <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--saffron)' }} />}
                            </div>
                            {option}
                        </button>
                    );
                })}
            </div>

            {isSubmitted && (
                <div style={{
                    padding: '1.5rem',
                    borderRadius: '12px',
                    backgroundColor: selectedOption === currentQuestion.correct_index ? '#E6F4EA' : '#FCE8E6',
                    marginBottom: '2rem',
                    fontSize: '0.95rem',
                    lineHeight: '1.6'
                }}>
                    <strong>{selectedOption === currentQuestion.correct_index ? "Correct!" : "Incorrect."}</strong> {currentQuestion.explanation}
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {!isSubmitted ? (
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        disabled={selectedOption === null}
                        style={{ opacity: selectedOption === null ? 0.5 : 1 }}
                    >
                        Submit Answer
                    </Button>
                ) : (
                    <Button variant="primary" onClick={handleNext}>
                        {currentQuestionIndex + 1 < totalQuestions ? "Next Question" : "Finish Quiz"}
                    </Button>
                )}
            </div>
        </div>
    );
}
