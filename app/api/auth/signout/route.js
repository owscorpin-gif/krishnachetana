import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

async function performSignOut(request) {
    try {
        const cookieStore = await cookies();
        const sid = cookieStore.get('kc_session_id')?.value;

        // 1. Revoke session in user_sessions if exists
        if (sid) {
            try {
                const adminSupabase = await createAdminClient();
                await adminSupabase
                    .from('user_sessions')
                    .update({ is_revoked: true })
                    .eq('session_id', sid);
            } catch (err) {
                console.warn("[SIGNOUT API] Session revocation warning:", err.message);
            }
        }

        // 2. Sign out in Supabase server client
        try {
            const supabase = await createClient();
            await supabase.auth.signOut({ scope: 'global' });
        } catch (err) {
            console.warn("[SIGNOUT API] Supabase server signOut warning:", err.message);
        }

        const isGet = request.method === 'GET';
        const response = isGet 
            ? NextResponse.redirect(new URL('/login?signed_out=true', request.url))
            : NextResponse.json({ success: true });

        // 3. Explicitly expire every cookie found in the request
        const allCookies = cookieStore.getAll();
        allCookies.forEach(c => {
            response.cookies.delete(c.name);
            response.cookies.set(c.name, '', { path: '/', maxAge: 0, expires: new Date(0) });
        });

        // Ensure kc_session_id is deleted
        response.cookies.delete('kc_session_id');
        response.cookies.set('kc_session_id', '', { path: '/', maxAge: 0, expires: new Date(0) });

        // 4. Force browser to purge cache, cookies, and local storage (W3C Clear-Site-Data)
        response.headers.set('Clear-Site-Data', '"cache", "cookies", "storage"');
        response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
        response.headers.set('Pragma', 'no-cache');
        response.headers.set('Expires', '0');

        return response;
    } catch (err) {
        console.error("[SIGNOUT API] Error during signout:", err);
        const response = NextResponse.json({ success: false, error: err.message }, { status: 500 });
        response.headers.set('Clear-Site-Data', '"cache", "cookies", "storage"');
        response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        return response;
    }
}

export async function POST(request) {
    return performSignOut(request);
}

export async function GET(request) {
    return performSignOut(request);
}

