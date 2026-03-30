import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

// Simple Edge-Compatible Rate Limiter (In-Memory per instance)
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS = 100 // max requests per minute per IP
const requestCounts = new Map()

// Cleanup old entries every minute
if (typeof setInterval !== 'undefined') {
    setInterval(() => requestCounts.clear(), 10 * 60 * 1000)
}

export async function updateSession(request) {
    const ip = request.ip || request.headers.get('x-forwarded-for') || 'anonymous'
    const now = Date.now()

    // Check Rate Limit
    const rateData = requestCounts.get(ip) || { count: 0, startTime: now }
    if (now - rateData.startTime > RATE_LIMIT_WINDOW) {
        rateData.count = 1
        rateData.startTime = now
    } else {
        rateData.count++
    }
    requestCounts.set(ip, rateData)

    // Enforce HTTPS in production
    if (
        process.env.NODE_ENV === 'production' &&
        request.headers.get('x-forwarded-proto') !== 'https'
    ) {
        return NextResponse.redirect(
            `https://${request.headers.get('host')}${request.nextUrl.pathname}`,
            301
        )
    }

    if (rateData.count > MAX_REQUESTS) {
        console.warn(`[RATE LIMIT] IP: ${ip} hit limit (${rateData.count}/${MAX_REQUESTS})`);
        return new NextResponse('Too Many Requests. Patience is a virtue.', { status: 429 })
    }

    let supabaseResponse = NextResponse.next({
        request,
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
                    supabaseResponse = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // IMPORTANT: Avoid writing any logic between createServerClient and
    // supabase.auth.getUser(). A simple mistake can make it very hard to debug
    // issues with users being randomly logged out.

    let user = null;

    try {
        const { data: authData } = await supabase.auth.getUser()
        user = authData.user;

        // 0. Check Persistent IP Block
        const { data: isBlocked } = await supabase
            .from('blocked_ips')
            .select('id')
            .eq('ip_address', ip)
            .maybeSingle();

        if (isBlocked) {
            return new NextResponse('Access Denied. Your IP is blocked for security reasons.', { status: 403 });
        }

        // 0.1 Check if session is revoked (Account Sharing Prevention)
        if (user) {
            const sid = request.cookies.get('kc_session_id')?.value;
            if (sid) {
                const { data: sessionRecord } = await supabase
                    .from('user_sessions')
                    .select('is_revoked')
                    .eq('session_id', sid)
                    .maybeSingle();

                if (sessionRecord?.is_revoked) {
                    // Force Sign Out
                    await supabase.auth.signOut();
                    const url = request.nextUrl.clone()
                    url.pathname = '/auth/login'
                    url.searchParams.set('reason', 'session_limit')
                    const response = NextResponse.redirect(url);
                    // Clear the cookie so it doesn't loop
                    response.cookies.delete('kc_session_id');
                    return response;
                }
            }
        }
    } catch (err) {
        console.error('Middleware Supabase Error:', err);
    }

    const pathname = request.nextUrl.pathname
    const isLessonRoute = /^\/courses\/[^\/]+\/[^\/]+$/.test(pathname)

    // 1. Protection for Admin Routes
    if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
        if (!user) {
            const url = request.nextUrl.clone()
            url.pathname = '/admin/login'
            return NextResponse.redirect(url)
        }

        // Fetch profile to check role
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
            const url = request.nextUrl.clone()
            url.pathname = '/login'
            url.searchParams.set('error', 'unauthorized')
            return NextResponse.redirect(url)
        }
    }

    // 2. NEW: Protection for Lesson URLs (Anti-Sharing)
    if (isLessonRoute) {
        const lessonId = pathname.split('/').pop()
        const token = request.nextUrl.searchParams.get('token')

        // If no user, they should be redirected to login anyway
        if (!user) {
            const url = request.nextUrl.clone()
            url.pathname = '/login'
            url.searchParams.set('redirect', pathname)
            return NextResponse.redirect(url)
        }

        // Verify the token if it's NOT a free preview (or just verify it anyway for strictness)
        // Note: We'll do a more granular check in the Page component, 
        // but here we can catch direct URL sharing without tokens.

        // However, middleware can't easily check 'is_free_preview' without a DB call.
        // So we enforce that ALL lesson access via URL must have a valid token if logged in.
        const { verifyLessonToken } = await import('@/lib/security')
        const isValid = await verifyLessonToken(token, user.id, lessonId)

        if (!isValid) {
            // If invalid token, redirect back to course page to "re-generate" a token
            const courseSlug = pathname.split('/')[2]
            const url = request.nextUrl.clone()
            url.pathname = `/courses/${courseSlug}`
            url.searchParams.delete('token')
            return NextResponse.redirect(url)
        }
    }

    return supabaseResponse
}
