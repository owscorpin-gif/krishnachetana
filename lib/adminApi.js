import { supabase } from './supabase';
import { sanitizeInput, validateSchema, logSecurityEvent } from './api_security';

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
            const sanitized = sanitizeInput(category);
            const { isValid, errors } = validateSchema(sanitized, { name: 'string', slug: 'string' });
            if (!isValid) throw new Error(`Validation failed: ${errors.join(', ')}`);

            const { data, error } = await supabase
                .from('categories')
                .insert([sanitized])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            logSecurityEvent('Failed Category Creation', { error: err.message, category });
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async deleteCategory(id) {
        try {
            const { error } = await supabase
                .from('categories')
                .delete()
                .eq('id', id);
            if (error) throw error;
        } catch (err) {
            console.error("deleteCategory Error:", err);
            throw new Error("Something went wrong. Please try again.");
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
            const sanitized = sanitizeInput({
                ...course,
                start_date: course.start_date || null,
                level: course.level || 'Beginner'
            });
            const { isValid, errors } = validateSchema(sanitized, { title: 'string', slug: 'string', category_id: 'string' });
            if (!isValid) throw new Error(`Validation failed: ${errors.join(', ')}`);

            const { data, error } = await supabase
                .from('courses')
                .insert([sanitized])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            logSecurityEvent('Failed Course Creation', { error: err.message, course });
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async deleteCourse(id) {
        try {
            const { error } = await supabase
                .from('courses')
                .delete()
                .eq('id', id);
            if (error) throw error;
        } catch (err) {
            console.error("deleteCourse Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    // Lessons
    async getLessons(courseId) {
        try {
            const { data, error } = await supabase
                .from('lessons')
                .select('*')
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
            const sanitized = sanitizeInput(lesson);
            const { isValid, errors } = validateSchema(sanitized, { title: 'string', slug: 'string', course_id: 'string', youtube_url: 'string' });
            if (!isValid) throw new Error(`Validation failed: ${errors.join(', ')}`);

            const { data, error } = await supabase
                .from('lessons')
                .insert([sanitized])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            logSecurityEvent('Failed Lesson Creation', { error: err.message, lesson });
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async deleteLesson(id) {
        try {
            const { error } = await supabase
                .from('lessons')
                .delete()
                .eq('id', id);
            if (error) throw error;
        } catch (err) {
            console.error("deleteLesson Error:", err);
            throw new Error("Something went wrong. Please try again.");
        }
    },

    // Quizzes
    async getQuiz(lessonId) {
        try {
            const { data, error } = await supabase
                .from('quizzes')
                .select('*')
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
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            logSecurityEvent('Failed Quiz Save', { error: err.message, quiz });
            throw new Error("Something went wrong. Please try again.");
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
            const sanitized = sanitizeInput(teacher);
            const { isValid, errors } = validateSchema(sanitized, { name: 'string', slug: 'string' });
            if (!isValid) throw new Error(`Validation failed: ${errors.join(', ')}`);

            const { data, error } = await supabase
                .from('teachers')
                .insert([sanitized])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            logSecurityEvent('Failed Teacher Creation', { error: err.message, teacher });
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async deleteTeacher(id) {
        try {
            const { error } = await supabase
                .from('teachers')
                .delete()
                .eq('id', id);
            if (error) throw error;
        } catch (err) {
            console.error("deleteTeacher Error:", err);
            throw new Error("Something went wrong. Please try again.");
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
            const sanitized = sanitizeInput(item);
            const { isValid, errors } = validateSchema(sanitized, { title: 'string', category: 'string' });
            if (!isValid) throw new Error(`Validation failed: ${errors.join(', ')}`);

            const { data, error } = await supabase
                .from('library_items')
                .insert([sanitized])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            logSecurityEvent('Failed Library Item Creation', { error: err.message, item });
            throw new Error("Something went wrong. Please try again.");
        }
    },

    async deleteLibraryItem(id) {
        try {
            const { error } = await supabase
                .from('library_items')
                .delete()
                .eq('id', id);
            if (error) throw error;
        } catch (err) {
            console.error("deleteLibraryItem Error:", err);
            throw new Error("Something went wrong. Please try again.");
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
            // Migrated to secure RPC to resolve Supabase security warning
            const { data, error } = await supabase.rpc('get_admin_dashboard_roster', { search_term: null });
            if (error) throw error;
            
            // Filter for only students (non-admins)
            return (data || []).filter(s => s.role !== 'admin' && s.role !== 'super_admin');
        } catch (err) {
            console.error("Error fetching students:", err.message || err);
            throw err;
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
            // Migrated to secure RPC to resolve Supabase security warning
            const { data, error } = await supabase.rpc('get_admin_dashboard_roster', { search_term: null });
            if (error) throw error;

            // Filter for only standard admins
            return (data || []).filter(s => s.role === 'admin');
        } catch (err) {
            console.error("Error fetching admins:", err.message || err);
            throw err;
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
            // Migrated to secure RPC to resolve Supabase security warning
            const { data, error } = await supabase.rpc('get_admin_dashboard_roster', { search_term: query });
            if (error) throw error;

            // We filter results locally if needed, but the RPC handles ILIKE filtering now
            return (data || []).slice(0, 5);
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
    }
};
