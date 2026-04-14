"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Server Action to enroll a student in a course.
 * Uses Admin Client to bypass RLS for enrollment insertion.
 */
export async function enrollInCourseAction(formData) {
    try {
        const courseId = formData.get("courseId");
        const slug = formData.get("slug");

        if (!courseId) throw new Error("Course ID is required.");

        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            throw new Error("Unauthorized: You must be logged in to enroll.");
        }

        const adminSupabase = await createAdminClient();

        // 1. Check if already enrolled
        const { data: existing } = await adminSupabase
            .from('enrollments')
            .select('id')
            .eq('user_id', user.id)
            .eq('course_id', courseId)
            .single();

        if (existing) {
            return { success: true, message: "Already enrolled." };
        }

        // 2. Perform Enrollment
        const { error } = await adminSupabase
            .from('enrollments')
            .insert([{
                user_id: user.id,
                course_id: courseId,
                status: 'active'
            }]);

        if (error) {
            console.error("[SERVER ACTION] Enrollment Error:", error);
            throw error;
        }

        // 3. Revalidate the course page
        revalidatePath(`/courses/${slug}`);

        return { success: true };
    } catch (err) {
        console.error("[SERVER ACTION] enrollInCourseAction Failure:", err);
        return { success: false, error: err.message || "Enrollment failed. Please try again." };
    }
}
