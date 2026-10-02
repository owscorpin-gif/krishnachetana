import { supabase } from './supabase';
import { validateUploadFile } from './urlUtils';

export const userApi = {
    /**
     * Update the current user's profile information.
     * Allowlists editable fields so that callers cannot smuggle sensitive
     * privilege fields (role, admin_access) through a client-side upsert.
     *
     * @param {string} userId      - The UUID of the user.
     * @param {Object} profileData - The profile data to update.
     */
    async updateProfile(userId, profileData) {
        // ──────────────────────────────────────────────────────────────────────
        // SECURITY: Strip any fields that must not be mutated by end-users.
        //           role and admin_access are enforced at the database level by
        //           the tr_protect_profile_role trigger, but we also drop them
        //           here as a defence-in-depth measure.
        // ──────────────────────────────────────────────────────────────────────
        const ALLOWED_FIELDS = new Set([
            'full_name',
            'mobile',
            'avatar_url',
            'initiation_name',
            'spiritual_master',
            'temple_association',
            'father_name',
            'mother_name',
            'country',
            'address',
            'pin_code',
            'state',
            'city',
            'qualification',
            'profession',
        ]);

        const safe = Object.fromEntries(
            Object.entries(profileData).filter(([k]) => ALLOWED_FIELDS.has(k))
        );

        try {
            const { data, error } = await supabase
                .from('profiles')
                .upsert({ id: userId, ...safe }, { onConflict: 'id' })
                .select();

            if (error) throw error;
            return data[0];
        } catch (err) {
            console.error("Error updating profile:", err.message);
            throw err;
        }
    },

    /**
     * Fetch the current user's profile with all details.
     * @param {string} userId - The UUID of the user.
     */
    async getProfile(userId) {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) throw error;
            return data;
        } catch (err) {
            console.error("Error fetching profile:", err.message);
            throw err;
        }
    },

    /**
     * Fetch user's enrolled courses and progress.
     * @param {string} userId - The UUID of the user.
     */
    async getEnrolledCourses(userId) {
        try {
            const { data, error } = await supabase
                .from('enrollments')
                .select(`
                    id,
                    status,
                    enrolled_at,
                    course_id,
                    courses (
                        title,
                        slug,
                        image_url,
                        description
                    )
                `)
                .eq('user_id', userId);

            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error("Error fetching enrollments:", err.message);
            throw err;
        }
    },

    /**
     * Upload an avatar to the 'avatars' bucket and update the profile.
     * @param {string} userId - The UUID of the user.
     * @param {File} file - The image file to upload.
     */
    async uploadAvatar(userId, file) {
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${userId}/${Math.random()}.${fileExt}`;
            const filePath = `${fileName}`;

            // 1. Upload to Storage
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            // 3. Update Profiles Table
            await this.updateProfile(userId, { avatar_url: publicUrl });

            return publicUrl;
        } catch (err) {
            console.error("Error uploading avatar:", err.message);
            throw err;
        }
    },

    /**
     * Submit a community story / testimonial.
     * @param {Object} testimonialData - The testimonial fields.
     */
    async submitTestimonial(testimonialData) {
        try {
            const { data, error } = await supabase
                .from('testimonials')
                .insert([testimonialData])
                .select();

            if (error) throw error;
            return data[0];
        } catch (err) {
            console.error("Error submitting testimonial:", err.message);
            throw err;
        }
    }
};
