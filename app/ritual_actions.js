"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Student: Book a ritual
 */
export async function bookRitualAction(formData) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        const ritualId = formData.get("ritualId");
        const userName = formData.get("userName");
        const mobile = formData.get("mobile");
        const whatsapp = formData.get("whatsapp");
        const ritualTitle = formData.get("ritualTitle");

        if (!userName || !mobile || !ritualId) {
            throw new Error("Missing required fields.");
        }

        const adminSupabase = await createAdminClient();

        // 1. Save Booking
        const { data: booking, error: bookingError } = await adminSupabase
            .from('ritual_bookings')
            .insert([{
                user_id: user?.id || null,
                ritual_id: ritualId,
                user_name: userName,
                mobile: mobile,
                whatsapp: whatsapp || null,
                status: 'pending'
            }])
            .select()
            .single();

        if (bookingError) throw bookingError;

        // 2. Notify Admins
        // 2a. Find who is assigned to rituals (or notify all admins/superadmins)
        const { data: admins } = await adminSupabase
            .from('profiles')
            .select('id')
            .in('role', ['admin', 'super_admin']);

        if (admins) {
            const notifications = admins.map(admin => ({
                user_id: admin.id,
                message: `New Ritual Booking: ${ritualTitle} requested by ${userName}.`,
                type: 'ritual_booking',
                link: '/admin/dashboard'
            }));

            await adminSupabase.from('notifications').insert(notifications);
        }

        return { success: true };
    } catch (err) {
        console.error("bookRitualAction Error:", err);
        return { success: false, error: err.message };
    }
}

/**
 * Admin: Create/Update Ritual
 */
export async function manageRitualAction(ritualData) {
    try {
        const adminSupabase = await createAdminClient();
        
        const { data, error } = await adminSupabase
            .from('rituals')
            .upsert(ritualData)
            .select();

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true, data };
    } catch (err) {
        return { success: false, error: err.message };
    }
}

/**
 * Super Admin: Assign Admin to Booking
 */
export async function assignBookingAdminAction(bookingId, adminId) {
    try {
        const adminSupabase = await createAdminClient();
        const { error } = await adminSupabase
            .from('ritual_bookings')
            .update({ assigned_admin_id: adminId })
            .eq('id', bookingId);

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true };
    } catch (err) {
        return { success: false, error: err.message };
    }
}

/**
 * Admin: Update Booking Status
 */
export async function updateBookingStatusAction(bookingId, status) {
    try {
        const adminSupabase = await createAdminClient();
        const { error } = await adminSupabase
            .from('ritual_bookings')
            .update({ status })
            .eq('id', bookingId);

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true };
    } catch (err) {
        return { success: false, error: err.message };
    }
}

/**
 * Admin: Delete Booking
 */
export async function deleteBookingAction(bookingId) {
    try {
        const adminSupabase = await createAdminClient();
        const { error } = await adminSupabase
            .from('ritual_bookings')
            .delete()
            .eq('id', bookingId);
        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true };
    } catch (err) {
        return { success: false, error: err.message };
    }
}
