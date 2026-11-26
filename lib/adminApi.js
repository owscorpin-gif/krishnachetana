import { supabase } from './supabase';
import { sanitizeInput, validateSchema, logSecurityEvent } from './api_security';
import { 
    createTeacherAction, deleteTeacherAction,
    createCategoryAction, deleteCategoryAction,
    createCourseAction, deleteCourseAction,
    createBookAction, deleteBookAction,
    createLessonAction, deleteLessonAction,
    createLibraryItemAction, deleteLibraryItemAction,
    createTestimonialAction, updateTestimonialAction, deleteTestimonialAction
} from '@/app/admin_actions';
import { 
    manageRitualAction, 
    updateBookingStatusAction, 
    assignBookingAdminAction,
    deleteBookingAction
} from '@/app/ritual_actions';

function handleStaleAction(err) {
    if (typeof window !== 'undefined') {
        const msg = (err?.message || String(err)).toLowerCase();
        if (msg.includes("was not found on the server") || msg.includes("failed-to-find-server-action")) {
            alert("A new website version has been deployed. The page will reload now to apply the latest updates.");
            window.location.reload();
            return true;
        }
    }
    return false;
}

export const adminApi = {
    // Categories
    async getCategories() {
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('name');
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getCategories Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async createCategory(category) {
        try {
            const result = await createCategoryAction(category);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createCategory Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    async deleteCategory(id) {
        try {
            const result = await deleteCategoryAction(id);
            if (!result.success) throw new Error(result.error);
        } catch (err) {
            console.error("deleteCategory Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Courses
    async getCourses() {
        try {
            const { data, error } = await supabase
                .from('courses')
                .select(`
                    *,
                    categories (name)
                `)
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getCourses Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async createCourse(course) {
        try {
            const result = await createCourseAction(course);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createCourse Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    async deleteCourse(id) {
        try {
            const result = await deleteCourseAction(id);
            if (!result.success) throw new Error(result.error);
        } catch (err) {
            console.error("deleteCourse Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Books
    async getBooks(courseId) {
        try {
            const { data, error } = await supabase
                .from('books')
                .select('*')
                .eq('course_id', courseId)
                .order('order_index');
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getBooks Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async createBook(book) {
        try {
            const result = await createBookAction(book);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createBook Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    async deleteBook(id) {
        try {
            const result = await deleteBookAction(id);
            if (!result.success) throw new Error(result.error);
        } catch (err) {
            console.error("deleteBook Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Lessons
    async getLessons(courseId) {
        try {
            const { data, error } = await supabase
                .from('lessons')
                .select(
                    'id, course_id, book_id, title, slug, description, ' +
                    'youtube_url, order_index, is_free_preview, quiz_required, created_at'
                )
                .eq('course_id', courseId)
                .order('order_index');
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getLessons Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async createLesson(lesson) {
        try {
            const result = await createLessonAction(lesson);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createLesson Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    async deleteLesson(id) {
        try {
            const result = await deleteLessonAction(id);
            if (!result.success) throw new Error(result.error);
        } catch (err) {
            console.error("deleteLesson Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Quizzes
    async getQuiz(lessonId) {
        try {
            const { data, error } = await supabase
                .from('quizzes')
                // Admin dashboard needs questions/answers for editing — explicit select.
                .select(
                    'id, lesson_id, title, questions, passing_score, ' +
                    'is_live, is_active, created_at'
                )
                .eq('lesson_id', lessonId)
                .single();
            if (error && error.code !== 'PGRST116') throw error; // Handle "no rows returned"
            return data;
        } catch (err) {
            console.error("Error fetching quiz:", err.message);
            throw err;
        }
    },

    async saveQuiz(quiz) {
        try {
            const sanitized = sanitizeInput(quiz);
            // Quiz structure is more complex, but we sanitize the strings within it
            const { data, error } = await supabase
                .from('quizzes')
                .upsert([sanitized])
                .select('id, lesson_id, title, questions, passing_score, is_live, is_active, created_at');
            if (error) throw error;
            return data[0];
        } catch (err) {
            console.error("saveQuiz Error:", err);
            logSecurityEvent('Failed Quiz Save', { error: err.message, quiz });
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Teachers
    async getTeachers() {
        try {
            const { data, error } = await supabase
                .from('teachers')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getTeachers Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async createTeacher(teacher) {
        try {
            const result = await createTeacherAction(teacher);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createTeacher Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    async deleteTeacher(id) {
        try {
            const result = await deleteTeacherAction(id);
            if (!result.success) throw new Error(result.error);
        } catch (err) {
            console.error("deleteTeacher Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Library Items
    async getLibraryItems() {
        try {
            const { data, error } = await supabase
                .from('library_items')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getLibraryItems Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async createLibraryItem(item) {
        try {
            const result = await createLibraryItemAction(item);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createLibraryItem Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    async deleteLibraryItem(id) {
        try {
            const result = await deleteLibraryItemAction(id);
            if (!result.success) throw new Error(result.error);
        } catch (err) {
            console.error("deleteLibraryItem Error:", err);
            throw new Error(err.message || "Something went wrong. Please try again.");
        }
    },

    // Stats
    async getStats() {
        try {
            // Count total unique students via RPC
            const { data, error } = await supabase.rpc('get_total_students');
            if (error) throw error;

            let val = data;
            if (Array.isArray(data) && data.length > 0) {
                val = data[0];
            }
            if (val && typeof val === 'object' && 'count' in val) {
                val = val.count;
            }

            return { students: Number(val) || 0 };
        } catch (err) {
            console.error("Error fetching stats:", err.message);
            return { students: 0 };
        }
    },

    // Student Management
    async getStudents() {
        try {
            // Try secure RPC first
            const { data, error } = await supabase.rpc('get_admin_dashboard_roster', { search_term: null });
            if (!error && data) {
                return data.filter(s => s.role !== 'admin' && s.role !== 'super_admin');
            }

            // Fallback for admins without super_admin role
            const { data: profiles, error: pError } = await supabase
                .from('profiles')
                .select(`
                    *,
                    enrollments (
                        id,
                        course_id,
                        status
                    )
                `)
                .order('created_at', { ascending: false });

            if (pError) throw error || pError;
            return (profiles || []).filter(s => s.role !== 'admin' && s.role !== 'super_admin');
        } catch (err) {
            console.error("Error fetching students:", err.message || err);
            return [];
        }
    },

    async getStudentProgress(userId) {
        try {
            const { data: progress, error: progressError } = await supabase
                .from('user_progress')
                .select(`
                    *,
                    lessons (
                        title,
                        course_id,
                        courses (title)
                    )
                `)
                .eq('user_id', userId);

            if (progressError) throw progressError;

            const { data: results, error: resultsError } = await supabase
                .from('quiz_results')
                .select('*')
                .eq('user_id', userId);

            if (resultsError) throw resultsError;

            const { data: certificates, error: certError } = await supabase
                .from('certificates')
                .select('*')
                .eq('user_id', userId);

            if (certError) throw certError;

            return { progress: progress || [], results: results || [], certificates: certificates || [] };
        } catch (err) {
            console.error("Error fetching student progress:", err.message);
            throw err;
        }
    },

    async issueCertificate(certificate) {
        try {
            const { data, error } = await supabase
                .from('certificates')
                .insert([certificate])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            console.error("Error issuing certificate:", err.message);
            throw err;
        }
    },

    // Admin Management (Super Admin Only)
    async getAdmins() {
        try {
            // Try secure RPC first
            const { data, error } = await supabase.rpc('get_admin_dashboard_roster', { search_term: null });
            if (!error && data) {
                return data.filter(s => s.role === 'admin');
            }

            // Fallback
            const { data: profiles, error: pError } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'admin')
                .order('created_at', { ascending: false });

            if (pError) throw error || pError;
            return profiles || [];
        } catch (err) {
            console.error("Error fetching admins:", err.message || err);
            return [];
        }
    },

    async promoteToAdmin(userId, accessArray = []) {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ role: 'admin', admin_access: accessArray })
                .eq('id', userId);
            if (error) throw error;
        } catch (err) {
            console.error("Error promoting admin:", err.message);
            throw err;
        }
    },

    async demoteFromAdmin(userId) {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ role: 'user', admin_access: [] })
                .eq('id', userId);
            if (error) throw error;
        } catch (err) {
            console.error("Error demoting admin:", err.message);
            throw err;
        }
    },

    async purgeUser(userId) {
        try {
            const { error } = await supabase.rpc('delete_target_user', { target_id: userId });
            if (error) throw error;
        } catch (err) {
            console.error("Error purging user:", err.message);
            throw err;
        }
    },

    async updateAdminAccess(userId, accessArray) {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ admin_access: accessArray })
                .eq('id', userId);
            if (error) throw error;
        } catch (err) {
            console.error("Error updating admin access:", err.message);
            throw err;
        }
    },

    async searchProfiles(query) {
        try {
            // Try secure RPC first
            const { data, error } = await supabase.rpc('get_admin_dashboard_roster', { search_term: query });
            if (!error && data) {
                return data.slice(0, 5);
            }

            // Fallback
            const { data: profiles, error: pError } = await supabase
                .from('profiles')
                .select('*')
                .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
                .limit(5);

            if (pError) throw error || pError;
            return profiles || [];
        } catch (err) {
            console.error("Error searching profiles:", err.message);
            return [];
        }
    },

    // Advanced Security: Export Logs
    async exportSecurityLogs() {
        try {
            const { data, error } = await supabase
                .from('security_logs')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (!data || data.length === 0) return null;

            // Simple CSV Generation
            const headers = Object.keys(data[0]).join(',');
            const rows = data.map(log => {
                return Object.values(log).map(val => {
                    const str = String(val).replace(/"/g, '""');
                    return `"${str}"`;
                }).join(',');
            }).join('\n');

            const csvContent = `${headers}\n${rows}`;
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `security_audit_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            return true;
        } catch (err) {
            console.error("Export Error:", err);
            throw new Error("Failed to export logs.");
        }
    },

    // Rituals & Poojas
    async getRituals() {
        const { data, error } = await supabase
            .from('rituals')
            .select('*')
            .order('title');
        if (error) throw error;
        return data || [];
    },

    async manageRitual(ritual) {
        try {
            const result = await manageRitualAction(ritual);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            if (handleStaleAction(err)) return null;
            throw err;
        }
    },

    async getBookings() {
        // Fetch bookings with ritual titles, requester names, and assigned admin names
        const { data, error } = await supabase
            .from('ritual_bookings')
            .select(`
                *,
                rituals (title),
                profiles!user_id (full_name, avatar_url),
                assigned_admin:profiles!assigned_admin_id (full_name)
            `)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async updateBookingStatus(bookingId, status) {
        try {
            const result = await updateBookingStatusAction(bookingId, status);
            if (!result.success) throw new Error(result.error);
            return true;
        } catch (err) {
            if (handleStaleAction(err)) return false;
            throw err;
        }
    },

    async assignBookingAdmin(bookingId, adminId) {
        try {
            const result = await assignBookingAdminAction(bookingId, adminId);
            if (!result.success) throw new Error(result.error);
            return true;
        } catch (err) {
            if (handleStaleAction(err)) return false;
            throw err;
        }
    },

    async deleteBooking(bookingId) {
        try {
            const result = await deleteBookingAction(bookingId);
            if (!result.success) throw new Error(result.error);
            return true;
        } catch (err) {
            if (handleStaleAction(err)) return false;
            throw err;
        }
    },

    async getNotifications() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(10);
        if (error) throw error;
        return data || [];
    },

    // --- VOICES OF TRANSFORMATION (TESTIMONIALS) ---
    async getTestimonials() {
        try {
            const { data, error } = await supabase
                .from('testimonials')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("getTestimonials Error:", err);
            return [];
        }
    },

    async createTestimonial(testimonial) {
        try {
            const result = await createTestimonialAction(testimonial);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("createTestimonial Error:", err);
            throw new Error(err.message || "Failed to create testimonial.");
        }
    },

    async updateTestimonial(id, updates) {
        try {
            const result = await updateTestimonialAction(id, updates);
            if (!result.success) throw new Error(result.error);
            return result.data;
        } catch (err) {
            console.error("updateTestimonial Error:", err);
            throw new Error(err.message || "Failed to update testimonial.");
        }
    },

    async deleteTestimonial(id) {
        try {
            const result = await deleteTestimonialAction(id);
            if (!result.success) throw new Error(result.error);
            return true;
        } catch (err) {
            console.error("deleteTestimonial Error:", err);
            throw new Error(err.message || "Failed to delete testimonial.");
        }
    }
};
