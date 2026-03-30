import { createClient } from '@supabase/supabase-js';

// IMPORTANT: This route requires the SUPABASE_SERVICE_ROLE_KEY to securely bypass 
// standard auth rules and create a user natively without logging the Super Admin out.
export async function POST(req) {
    try {
        const { email, password, fullName, role = 'admin', accessLevel } = await req.json();

        if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
            return Response.json({ error: "Missing SUPABASE_SERVICE_ROLE_KEY in environment variables." }, { status: 500 });
        }

        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.SUPABASE_SERVICE_ROLE_KEY,
            { auth: { autoRefreshToken: false, persistSession: false } }
        );

        // 1. Create the user in auth.users
        const { data: userAuth, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { full_name: fullName }
        });

        if (authError) {
            return Response.json({ error: authError.message }, { status: 400 });
        }

        // 2. The profile is likely auto-created via trigger, so we update it.
        const targetAccess = role === 'admin' ? (accessLevel === 'all' ? ['all'] : [accessLevel]) : [];

        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({
                role: role,
                admin_access: targetAccess,
                full_name: fullName
            })
            .eq('id', userAuth.user.id);

        if (profileError) {
            return Response.json({ error: "User created, but failed to set profile data: " + profileError.message }, { status: 400 });
        }

        return Response.json({ success: true, user: userAuth.user });

    } catch (err) {
        console.error("Admin Creation Error:", err);
        return Response.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
