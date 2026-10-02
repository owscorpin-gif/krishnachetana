import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sanitizeRedirectPath } from '@/lib/urlUtils'

/**
 * Auth Callback Route — handles the OAuth / magic-link code exchange.
 *
 * SECURITY: `next` is validated with sanitizeRedirectPath() before use.
 *   • Rejects protocol-relative paths  (//)
 *   • Rejects backslash tricks         (/\)
 *   • Rejects scheme separators        (:) — covers javascript:, https:, etc.
 *   • Falls back to "/" on any invalid value
 *
 * The redirect base is always derived from request.nextUrl.origin (the
 * canonical origin Next.js computed from the incoming request), NOT from
 * the x-forwarded-host header directly, which can be spoofed by attackers
 * to turn this into an open redirector or SSRF vector.
 */
export async function GET(request) {
    const { searchParams } = request.nextUrl
    const code = searchParams.get('code')

    // Validate the post-login destination before using it.
    const rawNext = searchParams.get('next') ?? '/'
    const next = sanitizeRedirectPath(rawNext, '/')

    // Use the origin that Next.js has already resolved from the request.
    // In production behind a reverse proxy this is identical to what the
    // NEXT_PUBLIC_SITE_URL env var would give; in development it is localhost.
    const siteOrigin =
        process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ??
        request.nextUrl.origin

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            // Always build the redirect target from our known-good origin +
            // the validated local path.  Never splice in x-forwarded-host.
            return NextResponse.redirect(`${siteOrigin}${next}`)
        }
    }

    // Return the user to an error page with instructions.
    return NextResponse.redirect(`${siteOrigin}/auth/auth-code-error`)
}
