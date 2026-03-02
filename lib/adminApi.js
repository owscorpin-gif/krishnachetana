import { supabase } from './supabase';

const MOCK_DATA = {
    categories: [
        { id: '1', name: 'Software Development' },
        { id: '2', name: 'Art & Design' },
        { id: '3', name: 'Business' }
    ],
    courses: [
        { id: '1', title: 'Introduction to React', categories: { name: 'Software Development' }, created_at: new Date().toISOString() },
        { id: '2', title: 'Advanced Design Systems', categories: { name: 'Art & Design' }, created_at: new Date().toISOString() }
    ],
    lessons: [
        { id: '1', title: 'Getting Started', order_index: 0 },
        { id: '2', title: 'Hooks Deep Dive', order_index: 1 }
    ],
    stats: 1240
};

export const adminApi = {
    // Categories
    async getCategories() {
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('name');
            if (error) throw error;
            return data;
        } catch (err) {
            console.warn("Using mock categories due to error:", err.message);
            return MOCK_DATA.categories;
        }
    },

    async createCategory(category) {
        try {
            const { data, error } = await supabase
                .from('categories')
                .insert([category])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            return { ...category, id: Math.random().toString() };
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
            console.warn("Mock delete category success");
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
            return data;
        } catch (err) {
            console.warn("Using mock courses due to error:", err.message);
            return MOCK_DATA.courses;
        }
    },

    async createCourse(course) {
        try {
            const { data, error } = await supabase
                .from('courses')
                .insert([course])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            return { ...course, id: Math.random().toString() };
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
            console.warn("Mock delete course success");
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
            return data;
        } catch (err) {
            return MOCK_DATA.lessons;
        }
    },

    async createLesson(lesson) {
        try {
            const { data, error } = await supabase
                .from('lessons')
                .insert([lesson])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            return { ...lesson, id: Math.random().toString() };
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
            console.warn("Mock delete lesson success");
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
            return null;
        }
    },

    async saveQuiz(quiz) {
        try {
            const { data, error } = await supabase
                .from('quizzes')
                .upsert([quiz])
                .select();
            if (error) throw error;
            return data[0];
        } catch (err) {
            return quiz;
        }
    },

    // Stats
    async getStats() {
        try {
            // Count total unique students via RPC
            const { data, error } = await supabase.rpc('get_total_students');
            if (error) throw error;

            // Normalize: RPC might return a single value, an object {count: n}, 
            // or an array of one row [{count: n}]
            let val = data;
            if (Array.isArray(data) && data.length > 0) {
                val = data[0];
            }
            if (val && typeof val === 'object' && 'count' in val) {
                val = val.count;
            }

            return { students: Number(val) || 0 };
        } catch (err) {
            console.warn("Using mock stats due to error:", err.message);
            return { students: Number(MOCK_DATA.stats) || 0 };
        }
    },

    // Student Management
    async getStudents() {
        try {
            const { data, error } = await supabase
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
            if (error) throw error;
            return data;
        } catch (err) {
            console.warn("Error fetching students:", err.message);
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

            return { progress, results, certificates };
        } catch (err) {
            console.warn("Error fetching student progress:", err.message);
            return { progress: [], results: [], certificates: [] };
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
    }
};
