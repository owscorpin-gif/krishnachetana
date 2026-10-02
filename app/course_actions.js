"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Server Action: Self-enroll in a course.
 *
 * SECURITY RULES
 * ──────────────
 * 1. The course must exist (fetched from DB, not taken from the client).
 * 2. Self-enrollment is only permitted when the course is:
 *      - course_type = 'free'  OR
 *      - has is_self_enroll_eligible = true
 *    For any other course the action returns an error and directs the user to
 *    contact an admin.  Restricted courses must be enrolled via the admin
 *    enrollment path (adminApi.enrollStudent / the admin dashboard).
 * 3. The admin client is used only for the duplicate-check and insert so that
 *    RLS is bypassed for the write path; the RLS anon guard on `enrollments`
 *    still applies for reads by normal users.
 */
export async function enrollInCourseAction(formData) {
    try {
        const courseId = formData.get("courseId");
        const slug = formData.get("slug");

        if (!courseId) throw new Error("Course ID is required.");

        // ── 1. Authenticate the calling user ────────────────────────────────
        const supabase = await createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            throw new Error("Unauthorized: You must be logged in to enroll.");
        }

        const adminSupabase = await createAdminClient();

        // ── 2. Load the course record from the database ──────────────────────
        //      Never trust the client for eligibility; derive it server-side.
        const { data: course, error: courseErr } = await adminSupabase
            .from("courses")
            .select("id, slug, course_type, is_self_enroll_eligible")
            .eq("id", courseId)
            .single();

        if (courseErr || !course) {
            throw new Error("Course not found.");
        }

        // ── 3. Check self-enrollment eligibility ─────────────────────────────
        //      Allow only 'free' courses or those explicitly flagged.
        const isFree = course.course_type === "free";
        const isEligible = course.is_self_enroll_eligible === true;

        if (!isFree && !isEligible) {
            return {
                success: false,
                error:
                    "This course requires admin approval for enrollment. " +
                    "Please contact an administrator to be enrolled.",
                requiresAdmin: true,
            };
        }

        // ── 4. Check if already enrolled ─────────────────────────────────────
        const { data: existing } = await adminSupabase
            .from("enrollments")
            .select("id")
            .eq("user_id", user.id)
            .eq("course_id", courseId)
            .maybeSingle();

        if (existing) {
            return { success: true, message: "Already enrolled." };
        }

        // ── 5. Perform enrollment ─────────────────────────────────────────────
        const { error: insertErr } = await adminSupabase
            .from("enrollments")
            .insert([
                {
                    user_id: user.id,
                    course_id: courseId,
                    status: "active",
                },
            ]);

        if (insertErr) {
            console.error("[SERVER ACTION] Enrollment Error:", insertErr);
            throw insertErr;
        }

        // ── 6. Revalidate the course page cache ───────────────────────────────
        revalidatePath(`/courses/${course.slug ?? slug}`);

        return { success: true };
    } catch (err) {
        console.error("[SERVER ACTION] enrollInCourseAction Failure:", err);
        return {
            success: false,
            error: err.message || "Enrollment failed. Please try again.",
        };
    }
}
