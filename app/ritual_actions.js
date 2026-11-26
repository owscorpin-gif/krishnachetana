"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireAdminOrSuperAdmin } from "@/lib/serverAuth";
import { sanitizeInput } from "@/lib/api_security";
import { revalidatePath } from "next/cache";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(val) {
    return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

const ALLOWED_BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

/**
 * Student / Guest: Book a ritual
 * Allows guest booking, but booking control fields are strictly set on the server.
 * Validates UUIDs and contact-field lengths.
 */
export async function bookRitualAction(formData) {
    try {
        const ritualId = formData.get("ritualId");
        const userNameRaw = formData.get("userName");
        const mobileRaw = formData.get("mobile");
        const whatsappRaw = formData.get("whatsapp");
        const ritualTitleRaw = formData.get("ritualTitle");

        // Validate ritualId UUID
        if (!isValidUUID(ritualId)) {
            return { success: false, error: "Validation error: Invalid ritual ID." };
        }

        // Validate contact-field lengths
        const userName = typeof userNameRaw === 'string' ? userNameRaw.trim() : '';
        if (userName.length < 2 || userName.length > 100) {
            return { success: false, error: "Validation error: Name must be between 2 and 100 characters." };
        }

        const mobile = typeof mobileRaw === 'string' ? mobileRaw.trim() : '';
        if (mobile.length < 7 || mobile.length > 20) {
            return { success: false, error: "Validation error: Mobile number must be between 7 and 20 characters." };
        }

        const whatsapp = typeof whatsappRaw === 'string' ? whatsappRaw.trim() : null;
        if (whatsapp && (whatsapp.length < 7 || whatsapp.length > 20)) {
            return { success: false, error: "Validation error: WhatsApp number must be between 7 and 20 characters." };
        }

        const ritualTitle = typeof ritualTitleRaw === 'string' ? ritualTitleRaw.trim().slice(0, 150) : 'Sacred Ritual';

        // Check if an authenticated user is present (guest booking is allowed)
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        let adminSupabase = supabase;
        if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
                adminSupabase = await createAdminClient();
            } catch (e) {
                console.warn("[bookRitualAction] Using authenticated client:", e.message);
            }
        }

        // Server sets booking control fields:
        // status is always initialized to 'pending'
        // assigned_admin_id is initialized to null
        const { data: booking, error: bookingError } = await adminSupabase
            .from('ritual_bookings')
            .insert([{
                user_id: user?.id || null,
                ritual_id: ritualId,
                user_name: sanitizeInput(userName),
                mobile: sanitizeInput(mobile),
                whatsapp: whatsapp ? sanitizeInput(whatsapp) : null,
                status: 'pending',
                assigned_admin_id: null
            }])
            .select()
            .single();

        if (bookingError) throw bookingError;

        // Notify Admins
        const { data: admins } = await adminSupabase
            .from('profiles')
            .select('id')
            .in('role', ['admin', 'super_admin']);

        if (admins && admins.length > 0) {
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
        return { success: false, error: err.message || "Failed to book ritual." };
    }
}

/**
 * Admin: Create/Update Ritual
 * Protected with admin helper.
 */
export async function manageRitualAction(ritualData) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        if (!ritualData || typeof ritualData !== 'object') {
            return { success: false, error: "Validation error: Invalid ritual data." };
        }

        if (ritualData.id && !isValidUUID(ritualData.id)) {
            return { success: false, error: "Validation error: Invalid ritual ID." };
        }

        let dbClient = supabase;
        if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
                dbClient = await createAdminClient();
            } catch (e) {
                console.warn("[manageRitualAction] Using authenticated client:", e.message);
            }
        }

        // Support deletion flag from dashboard
        if (ritualData.delete) {
            if (!ritualData.id || !isValidUUID(ritualData.id)) {
                return { success: false, error: "Validation error: Valid ID required for deletion." };
            }
            const { error } = await dbClient
                .from('rituals')
                .delete()
                .eq('id', ritualData.id);
            if (error) throw error;
            revalidatePath('/admin/dashboard');
            return { success: true };
        }

        const sanitized = sanitizeInput(ritualData);
        delete sanitized.delete;
        // If id is null or empty, delete it so Postgres auto-generates a UUID on insert
        if (!sanitized.id) {
            delete sanitized.id;
        }

        const { data, error } = await dbClient
            .from('rituals')
            .upsert(sanitized)
            .select();

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true, data };
    } catch (err) {
        console.error("manageRitualAction Error:", err);
        return { success: false, error: err.message || "Failed to save ritual." };
    }
}

/**
 * Admin: Assign Admin to Booking
 * Protected with admin helper. Validates UUIDs.
 */
export async function assignBookingAdminAction(bookingId, adminId) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        if (!isValidUUID(bookingId)) {
            return { success: false, error: "Validation error: Invalid booking ID." };
        }

        if (adminId && !isValidUUID(adminId)) {
            return { success: false, error: "Validation error: Invalid admin ID." };
        }

        let dbClient = supabase;
        if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
                dbClient = await createAdminClient();
            } catch (e) {}
        }

        const { error } = await dbClient
            .from('ritual_bookings')
            .update({ assigned_admin_id: adminId || null })
            .eq('id', bookingId);

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true };
    } catch (err) {
        console.error("assignBookingAdminAction Error:", err);
        return { success: false, error: err.message || "Failed to assign booking admin." };
    }
}

/**
 * Admin: Update Booking Status
 * Protected with admin helper. Validates status allowlist and booking UUID.
 */
export async function updateBookingStatusAction(bookingId, status) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        if (!isValidUUID(bookingId)) {
            return { success: false, error: "Validation error: Invalid booking ID." };
        }

        if (!status || !ALLOWED_BOOKING_STATUSES.includes(status)) {
            return { 
                success: false, 
                error: `Validation error: Invalid status. Allowed: ${ALLOWED_BOOKING_STATUSES.join(', ')}` 
            };
        }

        let dbClient = supabase;
        if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
                dbClient = await createAdminClient();
            } catch (e) {}
        }

        const { error } = await dbClient
            .from('ritual_bookings')
            .update({ status })
            .eq('id', bookingId);

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true };
    } catch (err) {
        console.error("updateBookingStatusAction Error:", err);
        return { success: false, error: err.message || "Failed to update booking status." };
    }
}

/**
 * Admin: Delete Booking
 * Protected with admin helper. Validates booking UUID.
 */
export async function deleteBookingAction(bookingId) {
    try {
        const { supabase } = await requireAdminOrSuperAdmin();

        if (!isValidUUID(bookingId)) {
            return { success: false, error: "Validation error: Invalid booking ID." };
        }

        let dbClient = supabase;
        if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
                dbClient = await createAdminClient();
            } catch (e) {}
        }

        const { error } = await dbClient
            .from('ritual_bookings')
            .delete()
            .eq('id', bookingId);

        if (error) throw error;
        revalidatePath('/admin/dashboard');
        return { success: true };
    } catch (err) {
        console.error("deleteBookingAction Error:", err);
        return { success: false, error: err.message || "Failed to delete booking." };
    }
}
