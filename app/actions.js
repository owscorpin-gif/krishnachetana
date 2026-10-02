"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { secureHandleError } from "@/lib/api_security";

// ─────────────────────────────────────────────────────────────────────────────
// Helper: assert the calling user is actively enrolled in a course
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Verifies:
 *  1. The lesson exists and belongs to `courseId` (prevents cross-course writes).
 *  2. The user has an active enrollment in that course.
 *
 * Returns { ok, lesson } on success or { ok: false, error } on failure.
 * Uses `createAdminClient()` so it can read protected lesson columns.
 *
 * @param {string} userId
 * @param {string} lessonId
 * @returns {Promise<{ ok: boolean; lesson?: object; error?: string }>}
 */
async function assertEnrolledInLesson(userId, lessonId) {
    const admin = await createAdminClient();

    // 1. Load the lesson (needs course_id + order_index for progression checks).
    const { data: lesson, error: lessonErr } = await admin
        .from("lessons")
        .select("id, course_id, order_index, is_free_preview, quiz_required")
        .eq("id", lessonId)
        .single();

    if (lessonErr || !lesson) {
        return { ok: false, error: "Lesson not found." };
    }

    // 2. Verify active enrollment.
    const { data: enrollment, error: enrollErr } = await admin
        .from("enrollments")
        .select("id, status")
        .eq("user_id", userId)
        .eq("course_id", lesson.course_id)
        .eq("status", "active")
        .maybeSingle();

    // Free-preview lessons are accessible without enrollment.
    if (!lesson.is_free_preview) {
        if (enrollErr || !enrollment) {
            return { ok: false, error: "Not enrolled in this course." };
        }
    }

    return { ok: true, lesson };
}

/**
 * Checks whether the previous lesson's quiz (if required) has been passed,
 * so a user cannot skip progression rules to write progress on a locked lesson.
 *
 * @param {string} userId
 * @param {{ course_id: string; order_index: number }} lesson
 * @returns {Promise<{ ok: boolean; error?: string }>}
 */
async function assertProgressionAllowed(userId, lesson) {
    if (lesson.order_index === 0) return { ok: true };

    const admin = await createAdminClient();

    // Find the immediately preceding lesson in this course.
    const { data: prevLesson } = await admin
        .from("lessons")
        .select("id, quiz_required")
        .eq("course_id", lesson.course_id)
        .eq("order_index", lesson.order_index - 1)
        .maybeSingle();

    if (!prevLesson) return { ok: true }; // No preceding lesson — OK.

    // If the previous lesson required a quiz, check the user passed it.
    if (prevLesson.quiz_required) {
        const { data: quizResult } = await admin
            .from("quiz_results")
            .select("is_passed")
            .eq("user_id", userId)
            .eq("lesson_id", prevLesson.id)
            .maybeSingle();

        if (!quizResult?.is_passed) {
            return {
                ok: false,
                error: "Previous lesson quiz must be passed before accessing this lesson.",
            };
        }
    }

    // Check the previous lesson is marked completed.
    const { data: prevProgress } = await admin
        .from("user_progress")
        .select("is_completed")
        .eq("user_id", userId)
        .eq("lesson_id", prevLesson.id)
        .maybeSingle();

    if (!prevProgress?.is_completed) {
        return {
            ok: false,
            error: "Previous lesson must be completed before marking this one.",
        };
    }

    return { ok: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// Server Action: updateLessonProgress
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Updates or creates a lesson progress record for the current user.
 * Validates enrollment and (for isCompleted=true) progression rules on the
 * server before writing, so a client cannot mark arbitrary lessons complete.
 */
export async function updateLessonProgress(lessonId, data) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: "Unauthorized" };

    // ── Verify enrollment and lesson–course membership ───────────────────────
    const { ok, lesson, error: eligErr } = await assertEnrolledInLesson(
        user.id,
        lessonId
    );
    if (!ok) return { success: false, error: eligErr };

    const { watchPercentage, lastPosition, isCompleted } = data;

    // ── For completion, also enforce progression rules ────────────────────────
    if (isCompleted) {
        const { ok: progOk, error: progErr } = await assertProgressionAllowed(
            user.id,
            lesson
        );
        if (!progOk) return { success: false, error: progErr };
    }

    const updateData = {
        user_id: user.id,
        lesson_id: lessonId,
        updated_at: new Date().toISOString(),
    };

    if (watchPercentage !== undefined)
        updateData.watch_percentage = Math.min(100, Math.max(0, Math.round(watchPercentage)));
    if (lastPosition !== undefined)
        updateData.last_position = Math.max(0, lastPosition);
    if (isCompleted !== undefined) {
        updateData.is_completed = isCompleted;
        if (isCompleted) updateData.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
        .from("user_progress")
        .upsert(updateData, { onConflict: "user_id,lesson_id" });

    if (error) {
        return await secureHandleError(error, {
            eventType: "UPDATE_LESSON_PROGRESS_ERROR",
            lessonId,
        });
    }

    return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// Server Action: saveQuizResult
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Accepts only the raw submitted answers from the client.
 * Loads the correct answers from the database via `createAdminClient()` and
 * calculates the score and pass/fail flag entirely on the server, so the
 * client can never forge a score.
 *
 * @param {string}   lessonId        - UUID of the lesson.
 * @param {number[]} submittedAnswers - Array of 0-based selected-option indices.
 */
export async function saveQuizResult(lessonId, submittedAnswers) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: "Unauthorized" };

    // ── Basic input validation ───────────────────────────────────────────────
    if (!Array.isArray(submittedAnswers)) {
        return { success: false, error: "Invalid answers format." };
    }

    // ── Verify enrollment and lesson–course membership ───────────────────────
    const { ok, lesson, error: eligErr } = await assertEnrolledInLesson(
        user.id,
        lessonId
    );
    if (!ok) return { success: false, error: eligErr };

    // ── Load quiz with correct answers via admin client ──────────────────────
    //    The `questions` column (containing correct_index) is NOT readable by
    //    the authenticated role; only service_role / admin can access it.
    const admin = await createAdminClient();
    const { data: quiz, error: quizErr } = await admin
        .from("quizzes")
        .select("id, questions, passing_score, is_active")
        .eq("lesson_id", lessonId)
        .single();

    if (quizErr || !quiz) {
        return { success: false, error: "Quiz not found for this lesson." };
    }

    if (!quiz.is_active) {
        return { success: false, error: "This quiz is not currently active." };
    }

    const questions = quiz.questions;
    if (!Array.isArray(questions) || questions.length === 0) {
        return { success: false, error: "Quiz has no questions." };
    }

    // Length must match — prevents partial-submission attacks.
    if (submittedAnswers.length !== questions.length) {
        return {
            success: false,
            error: `Expected ${questions.length} answers, got ${submittedAnswers.length}.`,
        };
    }

    // ── Grade on the server ──────────────────────────────────────────────────
    let correctCount = 0;
    for (let i = 0; i < questions.length; i++) {
        const selected = submittedAnswers[i];
        const correct = questions[i]?.correct_index;

        // Reject non-integer or out-of-range answers.
        const optionCount = Array.isArray(questions[i]?.options)
            ? questions[i].options.length
            : 0;
        if (
            typeof selected !== "number" ||
            !Number.isInteger(selected) ||
            selected < 0 ||
            selected >= optionCount
        ) {
            return { success: false, error: `Invalid answer for question ${i + 1}.` };
        }

        if (selected === correct) correctCount++;
    }

    const score = Math.round((correctCount / questions.length) * 100);
    const isPassed = score >= (quiz.passing_score ?? 60);

    // ── Persist result ───────────────────────────────────────────────────────
    const { error: quizResultErr } = await supabase
        .from("quiz_results")
        .upsert(
            {
                user_id: user.id,
                lesson_id: lessonId,
                score,
                is_passed: isPassed,
                last_attempt_at: new Date().toISOString(),
            },
            { onConflict: "user_id,lesson_id" }
        );

    if (quizResultErr) {
        return await secureHandleError(quizResultErr, {
            eventType: "SAVE_QUIZ_RESULT_ERROR",
            lessonId,
        });
    }

    // ── Mark lesson complete if passed ───────────────────────────────────────
    if (isPassed) {
        await updateLessonProgress(lessonId, { isCompleted: true });
    }

    revalidatePath(`/courses/[slug]/[lessonId]`, "page");
    return { success: true, score, isPassed };
}
