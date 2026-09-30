const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing environment variables. Please run with --env-file=.env.local");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: false // do not persist to local storage/cookies in script
    }
});

async function run() {
    const email = `test-user-${Date.now()}@example.com`;
    const password = 'TestPassword123!';

    console.log(`1. Signing up a new test user: ${email}...`);
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password
    });

    if (signUpError) {
        console.error("Signup failed:", signUpError.message);
        return;
    }

    const user = signUpData.user;
    console.log("Signup successful. User ID:", user.id);

    console.log("2. Attempting to insert a testimonial as the authenticated user...");
    const { data: insertData, error: insertError } = await supabase.from('testimonials').insert([{
        name: 'Test Authenticated User',
        role: 'Gita Student',
        content: 'Bhakti yoga changed my life!',
        rating: 5,
        user_id: user.id
    }]).select();

    if (insertError) {
        console.error("Testimonial insertion failed for authenticated user:", insertError);
    } else {
        console.log("Testimonial insertion succeeded! Inserted row:", insertData);
    }

    // Clean up the user if needed (can only do with service role, but we don't have to worry about this dummy user for now)
}

run();
