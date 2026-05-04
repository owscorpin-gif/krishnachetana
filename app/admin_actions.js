"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { sanitizeInput, validateSchema, logSecurityEvent } from "@/lib/api_security";

/**
 * Server Action to securely create a new teacher record.
 * Bypasses RLS by using the service role client, with manual role check.
 */
// --- INTERNAL HELPER FOR ADMIN ACTIONS ---
async function performAdminOperation(operationName, table, operation, dataOrId, schema = null, validationKeys = null) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) throw new Error("Unauthorized: No session found.");

        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
            throw new Error("Unauthorized: Administrative privileges required.");
        }

        const adminSupabase = await createAdminClient();

        if (operation === 'insert') {
            const sanitized = sanitizeInput(dataOrId);
            if (schema && validationKeys) {
                const { isValid, errors } = validateSchema(sanitized, validationKeys);
                if (!isValid) throw new Error(`Validation failed: ${errors.join(', ')}`);
            }
            
            const { data, error } = await adminSupabase
                .from(table)
                .insert([sanitized])
                .select();
            if (error) throw error;
            return { success: true, data: data[0] };
        } 
        
        if (operation === 'delete') {
            const { error } = await adminSupabase
                .from(table)
                .delete()
                .eq('id', dataOrId);
            if (error) throw error;
            return { success: true };
        }

        throw new Error("Invalid operation requested.");
    } catch (err) {
        console.error(`[SERVER ACTION] ${operationName} Failure:`, err);
        logSecurityEvent(`Failed ${operationName}`, { error: err.message });
        return { success: false, error: err.message || "Internal server error" };
    }
}

// --- TEACHERS ---
export async function createTeacherAction(teacherData) {
    return performAdminOperation('Teacher Creation', 'teachers', 'insert', {
        ...teacherData,
        course_count: parseInt(teacherData.course_count) || 0
    }, true, { name: 'string', slug: 'string' });
}

export async function deleteTeacherAction(teacherId) {
    return performAdminOperation('Teacher Deletion', 'teachers', 'delete', teacherId);
}

// --- CATEGORIES ---
export async function createCategoryAction(categoryData) {
    return performAdminOperation('Category Creation', 'categories', 'insert', categoryData, true, { name: 'string', slug: 'string' });
}

export async function deleteCategoryAction(categoryId) {
    return performAdminOperation('Category Deletion', 'categories', 'delete', categoryId);
}

// --- COURSES ---
export async function createCourseAction(courseData) {
    return performAdminOperation('Course Creation', 'courses', 'insert', {
        ...courseData,
        start_date: courseData.start_date || null,
        level: courseData.level || 'Beginner'
    }, true, { title: 'string', slug: 'string', category_id: 'string' });
}

export async function deleteCourseAction(courseId) {
    return performAdminOperation('Course Deletion', 'courses', 'delete', courseId);
}

// --- BOOKS ---
export async function createBookAction(bookData) {
    return performAdminOperation('Book Creation', 'books', 'insert', {
        ...bookData,
        google_drive_url: bookData.google_drive_url || null,
        order_index: parseInt(bookData.order_index) || 0
    }, true, { title: 'string', course_id: 'string' });
}

export async function deleteBookAction(bookId) {
    return performAdminOperation('Book Deletion', 'books', 'delete', bookId);
}

// --- LESSONS ---
export async function createLessonAction(lessonData) {
    return performAdminOperation('Lesson Creation', 'lessons', 'insert', lessonData, true, { title: 'string', slug: 'string', course_id: 'string', youtube_url: 'string' });
}

export async function deleteLessonAction(lessonId) {
    return performAdminOperation('Lesson Deletion', 'lessons', 'delete', lessonId);
}

// --- LIBRARY ITEMS ---
export async function createLibraryItemAction(itemData) {
    return performAdminOperation('Library Item Creation', 'library_items', 'insert', itemData, true, { title: 'string', category: 'string' });
}

export async function deleteLibraryItemAction(itemId) {
    return performAdminOperation('Library Item Deletion', 'library_items', 'delete', itemId);
}
