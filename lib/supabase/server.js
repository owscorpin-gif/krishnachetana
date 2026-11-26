import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
    const cookieStore = await cookies()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !anonKey) {
        throw new Error(
            "Supabase client configuration missing: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required."
        )
    }

    return createServerClient(
        supabaseUrl,
        anonKey,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // This can be ignored if you have middleware refreshing
                        // user sessions.
                    }
                },
            },
        }
    )
}

/**
 * Creates a Supabase client with the service role key.
 * Used for server-side tasks that require bypassing RLS (e.g., security logging).
 * SECURITY WARNING: NEVER USE THIS ON THE CLIENT SIDE.
 */
export async function createAdminClient() {
    let cookieStore = null
    try {
        cookieStore = await cookies()
    } catch {
        // Can be null if called outside a request context
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = 
        process.env.SUPABASE_SERVICE_ROLE_KEY || 
        process.env.SUPABASE_SERVICE_ROLE || 
        process.env.SUPABASE_SERVICE_KEY ||
        process.env.SERVICE_ROLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY

    // Fall back to anon key if service role key is not yet configured in production environment
    // to avoid the fatal crash: "Your project's URL and Key are required to create a Supabase client!"
    const keyToUse = serviceRoleKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !keyToUse) {
        throw new Error(
            "Supabase configuration missing: Please verify NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your hosting environment variables."
        )
    }

    if (!serviceRoleKey) {
        console.warn(
            "[SECURITY WARNING] SUPABASE_SERVICE_ROLE_KEY is missing in environment variables. Falling back to ANON_KEY with request cookies. Ensure SUPABASE_SERVICE_ROLE_KEY is set in Vercel settings."
        )
    }

    return createServerClient(
        supabaseUrl,
        keyToUse,
        {
            cookies: {
                getAll() { 
                    return cookieStore ? cookieStore.getAll() : [] 
                },
                setAll(cookiesToSet) {
                    try {
                        if (cookieStore) {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            )
                        }
                    } catch {}
                },
            },
        }
    )
}
