import { supabase } from './supabase';

export const adminApi = {
    // Categories
    async getCategories() {
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .order('name');
        if (error) throw error;
        return data;
    },

    async createCategory(category) {
        const { data, error } = await supabase
            .from('categories')
            .insert([category])
            .select();
        if (error) throw error;
        return data[0];
    },

    async deleteCategory(id) {
        const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    // Courses
    async getCourses() {
        const { data, error } = await supabase
            .from('courses')
            .select(`
                *,
                categories (name)
            `)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    async createCourse(course) {
        const { data, error } = await supabase
            .from('courses')
            .insert([course])
            .select();
        if (error) throw error;
        return data[0];
    },

    async deleteCourse(id) {
        const { error } = await supabase
            .from('courses')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    // Lessons
    async getLessons(courseId) {
        const { data, error } = await supabase
            .from('lessons')
            .select('*')
            .eq('course_id', courseId)
            .order('order_index');
        if (error) throw error;
        return data;
    },

    async createLesson(lesson) {
        const { data, error } = await supabase
            .from('lessons')
            .insert([lesson])
            .select();
        if (error) throw error;
        return data[0];
    },

    async deleteLesson(id) {
        const { error } = await supabase
            .from('lessons')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    // Quizzes
    async getQuiz(lessonId) {
        const { data, error } = await supabase
            .from('quizzes')
            .select('*')
            .eq('lesson_id', lessonId)
            .single();
        if (error && error.code !== 'PGRST116') throw error; // Handle "no rows returned"
        return data;
    },

    async saveQuiz(quiz) {
        const { data, error } = await supabase
            .from('quizzes')
            .upsert([quiz])
            .select();
        if (error) throw error;
        return data[0];
    },

    // Stats
    async getStats() {
        // Count total unique students via RPC
        const { data, error } = await supabase.rpc('get_total_students');
        if (error) {
            console.error("Error fetching student count:", error);
            return { students: 0 };
        }
        return { students: data };
    }
};
