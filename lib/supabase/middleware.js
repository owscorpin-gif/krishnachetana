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

    let user = null;

    try {
        const { data: authData } = await supabase.auth.getUser()
        user = authData?.user ?? null;

        // 0. Check Persistent IP Block
        const { data: isBlocked } = await supabase
            .from('blocked_ips')
            .select('id')
            .eq('ip_address', ip)
            .maybeSingle();

        if (isBlocked) {
            return new NextResponse('Access Denied. Your IP is blocked for security reasons.', { status: 403 });
        }
    } catch (err) {
        console.error('Middleware Supabase Auth Error:', err);
    }

    const pathname = request.nextUrl.pathname
    const isLessonRoute = /^\/courses\/[^\/]+\/[^\/]+$/.test(pathname)
    const isApiAdminRoute = pathname.startsWith('/api/admin')
    const isAdminPageRoute = pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')
    const isSuperAdminRoute = pathname.startsWith('/superadmin')
    const isAnyAdminRoute = isAdminPageRoute || isSuperAdminRoute
    const isDashboardRoute = pathname.startsWith('/dashboard')
    const isProtectedRoute = isApiAdminRoute || isAdminPageRoute || isSuperAdminRoute || isDashboardRoute

    const sid = request.cookies.get('kc_session_id')?.value

    // Helper for invalid/missing session handling on protected routes
    const rejectSession = (reason = 'session_invalid', status = 401) => {
        if (isApiAdminRoute) {
            const res = NextResponse.json({ error: `Unauthorized: ${reason}` }, { status });
            res.cookies.delete('kc_session_id');
            return res;
        }
        const url = request.nextUrl.clone();
        url.pathname = isAnyAdminRoute ? '/admin/login' : '/login';
        url.searchParams.set('error', reason);
        const res = NextResponse.redirect(url);
        res.cookies.delete('kc_session_id');
        res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        return res;
    };

    // 1. Enforce session and auth on protected routes
    if (isProtectedRoute) {
        // Enforce anti-cache headers so browsers never cache protected dashboard pages in BFCache
        supabaseResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
        supabaseResponse.headers.set('Pragma', 'no-cache');
        supabaseResponse.headers.set('Expires', '0');

        if (!user) {
            if (isApiAdminRoute) {
                return NextResponse.json({ error: "Unauthorized: Authentication required." }, { status: 401 });
            }
            const url = request.nextUrl.clone();
            url.pathname = isAnyAdminRoute ? '/admin/login' : '/login';
            url.searchParams.set('redirect', pathname);
            const res = NextResponse.redirect(url);
            res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
            return res;
        }

        // If user is authenticated, check session ID
        let currentSid = sid;
        if (!currentSid) {
            // Generate a session ID if not provided (e.g. fresh login or http development)
            currentSid = crypto.randomUUID();
            const isHttps = request.nextUrl.protocol === 'https:';
            supabaseResponse.cookies.set('kc_session_id', currentSid, {
                path: '/',
                maxAge: 60 * 60 * 24 * 30,
                sameSite: 'lax',
                secure: isHttps,
            });
            try {
                await supabase.from('user_sessions').upsert({
                    user_id: user.id,
                    session_id: currentSid,
                    user_agent: request.headers.get('user-agent')?.slice(0, 255) || 'server-session',
                    ip_address: ip,
                    is_revoked: false,
                    last_active_at: new Date().toISOString()
                }, { onConflict: 'session_id' });
            } catch (sessErr) {
                console.warn('[MIDDLEWARE] Failed to auto-provision session:', sessErr.message);
            }
        } else {
            // Lookup session record
            const { data: sessionRecord, error: sessionErr } = await supabase
                .from('user_sessions')
                .select('id, user_id, is_revoked')
                .eq('session_id', currentSid)
                .maybeSingle();

            if (sessionRecord) {
                // Reject user mismatch
                if (sessionRecord.user_id !== user.id) {
                    await supabase.auth.signOut();
                    return rejectSession('session_mismatch', 401);
                }

                // Reject revoked session bound to authenticated user
                if (sessionRecord.is_revoked) {
                    await supabase.auth.signOut();
                    const url = request.nextUrl.clone();
                    url.pathname = isAnyAdminRoute ? '/admin/login' : '/login';
                    url.searchParams.set('reason', 'session_limit');
                    const res = NextResponse.redirect(url);
                    res.cookies.delete('kc_session_id');
                    res.headers.set('Clear-Site-Data', '"cache", "cookies", "storage"');
                    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
                    return res;
                }
            } else if (!sessionErr) {
                // Auto-provision session if record not found yet (race condition right after login)
                try {
                    await supabase.from('user_sessions').upsert({
                        user_id: user.id,
                        session_id: currentSid,
                        user_agent: request.headers.get('user-agent')?.slice(0, 255) || 'server-session',
                        ip_address: ip,
                        is_revoked: false,
                        last_active_at: new Date().toISOString()
                    }, { onConflict: 'session_id' });
                } catch (upsertErr) {
                    console.warn('[MIDDLEWARE] Failed to upsert missing session record:', upsertErr.message);
                }
            }
        }
    } else if (user && sid) {
        // Non-protected routes: check if session is revoked, bound to authenticated user
        const { data: sessionRecord } = await supabase
            .from('user_sessions')
            .select('user_id, is_revoked')
            .eq('session_id', sid)
            .eq('user_id', user.id)
            .maybeSingle();

        if (sessionRecord?.is_revoked) {
            await supabase.auth.signOut();
            const url = request.nextUrl.clone();
            url.pathname = '/login';
            url.searchParams.set('reason', 'session_limit');
            const res = NextResponse.redirect(url);
            res.cookies.delete('kc_session_id');
            return res;
        }
    }

    // 2. Role-based Route Protection
    if (isApiAdminRoute) {
        // Cover /api/admin/* with admin checks and JSON 401/403 responses
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
            return NextResponse.json({ error: "Forbidden: Administrative privileges required." }, { status: 403 });
        }
    }

    if (isAdminPageRoute) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('role, admin_access')
            .eq('id', user.id)
            .single();

        const hasAdminAccess = profile && (
            profile.role === 'admin' ||
            profile.role === 'super_admin' ||
            (Array.isArray(profile.admin_access) && profile.admin_access.length > 0)
        );

        if (!hasAdminAccess) {
            const url = request.nextUrl.clone();
            url.pathname = '/login';
            url.searchParams.set('error', 'unauthorized');
            return NextResponse.redirect(url);
        }
    }

    if (isSuperAdminRoute) {
        // Require super_admin on /superadmin*
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profile || profile.role !== 'super_admin') {
            if (pathname.startsWith('/api/')) {
                return NextResponse.json({ error: "Forbidden: Super administrative privileges required." }, { status: 403 });
            }
            const url = request.nextUrl.clone();
            url.pathname = '/login';
            url.searchParams.set('error', 'unauthorized');
            return NextResponse.redirect(url);
        }
    }

    // 3. Protection for Lesson URLs (Anti-Sharing)
    if (isLessonRoute) {
        const lessonId = pathname.split('/').pop()
        const token = request.nextUrl.searchParams.get('token')

        if (!user) {
            const url = request.nextUrl.clone()
            url.pathname = '/login'
            url.searchParams.set('redirect', pathname)
            return NextResponse.redirect(url)
        }

        const { verifyLessonToken } = await import('@/lib/security')
        const isValid = await verifyLessonToken(token, user.id, lessonId)

        if (!isValid) {
            const courseSlug = pathname.split('/')[2]
            const url = request.nextUrl.clone()
            url.pathname = `/courses/${courseSlug}`
            url.searchParams.delete('token')
            return NextResponse.redirect(url)
        }
    }

    return supabaseResponse
}
