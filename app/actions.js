"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { secureHandleError } from "@/lib/api_security";

/**
 * Updates or creates a lesson progress record for the current user.
 */
export async function updateLessonProgress(lessonId, data) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { success: false, error: "Unauthorized" };

    const { watchPercentage, lastPosition, isCompleted } = data;

    const updateData = {
        user_id: user.id,
        lesson_id: lessonId,
        updated_at: new Date().toISOString()
    };

    if (watchPercentage !== undefined) updateData.watch_percentage = Math.round(watchPercentage);
    if (lastPosition !== undefined) updateData.last_position = lastPosition;
    if (isCompleted !== undefined) {
        updateData.is_completed = isCompleted;
        if (isCompleted) updateData.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
        .from('user_progress')
        .upsert(updateData, { onConflict: 'user_id,lesson_id' });

    if (error) {
        return await secureHandleError(error, { eventType: 'UPDATE_LESSON_PROGRESS_ERROR', lessonId });
    }

    return { success: true };
}

/**
 * Saves a quiz result and updates lesson completion if passed.
 */
export async function saveQuizResult(lessonId, score, isPassed) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { success: false, error: "Unauthorized" };

    // 1. Save Quiz Result
    const { error: quizError } = await supabase
        .from('quiz_results')
        .upsert({
            user_id: user.id,
            lesson_id: lessonId,
            score,
            is_passed: isPassed,
            last_attempt_at: new Date().toISOString()
        }, { onConflict: 'user_id,lesson_id' });

    if (quizError) {
        return await secureHandleError(quizError, { eventType: 'SAVE_QUIZ_RESULT_ERROR', lessonId });
    }

    // 2. If passed, automatically mark lesson as completed
    if (isPassed) {
        await updateLessonProgress(lessonId, { isCompleted: true });
    }

    revalidatePath(`/courses/[slug]/[lessonId]`, 'page');
    return { success: true };
}
