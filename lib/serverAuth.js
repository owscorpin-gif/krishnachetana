import { createClient } from "./supabase/server.js";

/**
 * Server-only authorization and authentication helper.
 * Provides user and role verification variants.
 * NOTE: Do NOT add 'use server' to this file.
 */

/**
 * Verifies that a valid authenticated session exists.
 * Returns { user, profile, supabase }.
 * Throws an error with statusCode = 401 if unauthenticated.
 */
export async function requireAuthenticatedUser(customSupabase = null) {
    const supabase = customSupabase || await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
        const error = new Error("Unauthorized: No session found.");
        error.statusCode = 401;
        throw error;
    }

    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    if (profileError && profileError.code !== 'PGRST116') {
        console.warn("[SERVER_AUTH] Failed to fetch profile:", profileError.message);
    }

    return { user, profile: profile || null, supabase };
}

/**
 * Verifies that the authenticated user has 'admin' or 'super_admin' role.
 * Returns { user, profile, supabase }.
 * Throws 401 if not logged in, 403 if insufficient privileges.
 */
export async function requireAdminOrSuperAdmin(customSupabase = null) {
    const { user, profile, supabase } = await requireAuthenticatedUser(customSupabase);

    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
        const error = new Error("Unauthorized: Administrative privileges required.");
        error.statusCode = 403;
        throw error;
    }

    return { user, profile, supabase };
}

/**
 * Verifies that the authenticated user has 'super_admin' role.
 * Returns { user, profile, supabase }.
 * Throws 401 if not logged in, 403 if insufficient privileges.
 */
export async function requireSuperAdmin(customSupabase = null) {
    const { user, profile, supabase } = await requireAuthenticatedUser(customSupabase);

    if (!profile || profile.role !== 'super_admin') {
        const error = new Error("Unauthorized: Super administrative privileges required.");
        error.statusCode = 403;
        throw error;
    }

    return { user, profile, supabase };
}

/**
 * Verifies that the authenticated user is a super_admin OR an admin with the specific permission granted.
 * Throws 401 if unauthenticated, 403 if permission is missing.
 */
export async function requireAdminPermission(permissionKey, customSupabase = null) {
    const { user, profile, supabase } = await requireAuthenticatedUser(customSupabase);

    if (!profile) {
        const error = new Error("Unauthorized: User profile not found.");
        error.statusCode = 403;
        throw error;
    }

    // Super admin has universal access
    if (profile.role === 'super_admin') {
        return { user, profile, supabase };
    }

    // Admin with 'all' or specific permission
    if (profile.role === 'admin') {
        const access = Array.isArray(profile.admin_access) ? profile.admin_access : [];
        if (access.includes('all') || access.includes(permissionKey)) {
            return { user, profile, supabase };
        }
    }

    const error = new Error(`Unauthorized: Insufficient privileges for '${permissionKey}'.`);
    error.statusCode = 403;
    throw error;
}
