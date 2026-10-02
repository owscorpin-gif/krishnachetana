import { supabase } from './supabase';

export const publicApi = {
    // Categories
    async getCategories() {
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .order('name');
        if (error) throw error;
        return data;
    },

    // Library Items
    async getLibraryItems() {
        const { data, error } = await supabase
            .from('library_items')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    // Teachers
    async getTeachers() {
        const { data, error } = await supabase
            .from('teachers')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    // Courses
    async getUpcomingCourses() {
        const now = new Date().toISOString();
        const { data, error } = await supabase
            .from('courses')
            .select(`
                *,
                categories (name, slug)
            `)
            .not('start_date', 'is', null)
            .gte('start_date', now)
            .order('start_date', { ascending: true })
            .limit(3);
        
        if (error) throw error;
        return data || [];
    },

    async getCourses(categorySlug = null) {
        let query = supabase
            .from('courses')
            .select(`
                *,
                categories (name, slug)
            `)
            .order('created_at', { ascending: false });

        if (categorySlug && categorySlug !== 'All') {
            query = query.eq('categories.slug', categorySlug);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
    },

    async getCourseBySlug(slug, supabaseClient = null) {
        const client = supabaseClient || supabase;
        const { data, error } = await client
            .from('courses')
            .select(`
                *,
                categories (name, slug),
                books (*),
                lessons (
                    id, course_id, book_id, title, slug, description,
                    order_index, is_free_preview, quiz_required, created_at
                )
            `)
            .eq('slug', slug)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return null;
            throw error;
        }

        // Sort books and lessons
        if (data.books) {
            data.books.sort((a, b) => a.order_index - b.order_index);
        }
        if (data.lessons) {
            data.lessons.sort((a, b) => a.order_index - b.order_index);
        }

        return data;
    },

    // Lessons
    async getLessonByCourseAndLessonSlug(courseSlug, lessonId, supabaseClient = null) {
        const client = supabaseClient || supabase;

        // First get the course
        const { data: course, error: courseError } = await client
            .from('courses')
            .select('id, title, slug, unlock_mode')
            .eq('slug', courseSlug)
            .single();

        if (courseError) {
            if (courseError.code === 'PGRST116') return null;
            throw courseError;
        }

        // Fetch sidebar lesson list — only non-sensitive columns.
        // youtube_url is intentionally excluded here; it is fetched below via
        // the admin client ONLY after enrollment/preview/progression checks pass.
        const { data: lessons, error: lessonsError } = await client
            .from('lessons')
            .select(
                'id, course_id, book_id, title, slug, description, ' +
                'order_index, is_free_preview, quiz_required, created_at'
            )
            .eq('course_id', course.id)
            .order('order_index');

        if (lessonsError) throw lessonsError;

        // Find the specific lesson (non-sensitive columns only)
        const currentLessonMeta = lessons.find(l => l.id === lessonId);

        return {
            course,
            lessons,
            currentLesson: currentLessonMeta || null,
        };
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

    // Testimonials / Stories
    async getTestimonials() {
        try {
            const { data, error } = await supabase
                .from('testimonials')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("Error fetching testimonials from Supabase:", err.message);
            return [];
        }
    }
};
