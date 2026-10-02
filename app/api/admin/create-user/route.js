import { createAdminClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/serverAuth";

const ALLOWED_ROLES = ['admin', 'student', 'user', 'teacher'];
const ALLOWED_ACCESS_LEVELS = [
    'all', 
    'courses', 
    'students', 
    'categories', 
    'lessons', 
    'quizzes', 
    'teachers', 
    'library'
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req) {
    try {
        // 1. Origin check against site origin
        const origin = req.headers.get('origin');
        const host = req.headers.get('host');
        if (origin) {
            try {
                const originUrl = new URL(origin);
                if (originUrl.host !== host) {
                    return Response.json({ error: "Forbidden: Origin mismatch." }, { status: 403 });
                }
            } catch {
                return Response.json({ error: "Forbidden: Invalid origin format." }, { status: 403 });
            }
        }

        // 2. Authorization: Require super_admin role before any service-role operations
        let auth;
        try {
            auth = await requireSuperAdmin();
        } catch (authErr) {
            const status = authErr.statusCode || 401;
            return Response.json({ error: authErr.message }, { status });
        }

        // 3. Body parsing and input validation
        const body = await req.json().catch(() => ({}));
        const { email, password, fullName, role = 'admin', accessLevel } = body;

        // Email validation
        if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
            return Response.json({ error: "Validation error: Valid email address is required." }, { status: 400 });
        }

        // Password length validation
        if (!password || typeof password !== 'string' || password.length < 6 || password.length > 128) {
            return Response.json({ error: "Validation error: Password must be between 6 and 128 characters." }, { status: 400 });
        }

        // Full name length validation
        const trimmedFullName = typeof fullName === 'string' ? fullName.trim() : '';
        if (trimmedFullName.length < 1 || trimmedFullName.length > 100) {
            return Response.json({ error: "Validation error: Full name must be between 1 and 100 characters." }, { status: 400 });
        }

        // Role allowlist validation
        if (!ALLOWED_ROLES.includes(role)) {
            return Response.json({ error: `Validation error: Invalid role '${role}'. Allowed roles: ${ALLOWED_ROLES.join(', ')}` }, { status: 400 });
        }

        // Access level allowlist validation (for admin roles)
        if (accessLevel && !ALLOWED_ACCESS_LEVELS.includes(accessLevel)) {
            return Response.json({ error: `Validation error: Invalid access level '${accessLevel}'.` }, { status: 400 });
        }

        if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
            return Response.json({ error: "Missing server configuration." }, { status: 500 });
        }

        const supabaseAdmin = await createAdminClient();

        // 4. Create user in auth.users
        const normalizedEmail = email.trim().toLowerCase();
        const { data: userAuth, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: normalizedEmail,
            password,
            email_confirm: true,
            user_metadata: { full_name: trimmedFullName }
        });

        if (authError) {
            // Hide raw Supabase errors
            console.error("[ADMIN_CREATE_USER] Supabase auth creation failed:", authError.message);
            return Response.json({ error: "User creation failed. Email may already be registered or invalid." }, { status: 400 });
        }

        // 5. Update user profile with assigned role and permissions
        const targetRole = role === 'user' ? 'student' : role;
        const targetAccess = targetRole === 'admin' 
            ? (accessLevel === 'all' ? ['all'] : [accessLevel || 'courses']) 
            : [];

        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({
                role: targetRole,
                admin_access: targetAccess,
                full_name: trimmedFullName
            })
            .eq('id', userAuth.user.id);

        if (profileError) {
            // Hide raw Supabase errors
            console.error("[ADMIN_CREATE_USER] Supabase profile update failed:", profileError.message);
            return Response.json({ error: "User created, but role configuration failed." }, { status: 500 });
        }

        return Response.json({ 
            success: true, 
            user: { 
                id: userAuth.user.id, 
                email: userAuth.user.email,
                role: targetRole 
            } 
        });

    } catch (err) {
        console.error("[ADMIN_CREATE_USER] Unexpected Error:", err);
        return Response.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
