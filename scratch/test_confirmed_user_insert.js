const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    console.error("Missing environment variables. Please run with --env-file=.env.local");
    process.exit(1);
}

const serviceClient = createClient(supabaseUrl, supabaseServiceKey);
const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: false
    }
});

async function run() {
    const email = `test-confirmed-${Date.now()}@example.com`;
    const password = 'TestPassword123!';

    console.log(`1. Creating a confirmed user using admin service role: ${email}...`);
    const { data: userData, error: userError } = await serviceClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true // Confirm email immediately
    });

    if (userError) {
        console.error("Failed to create user:", userError.message);
        return;
    }

    const userId = userData.user.id;
    console.log("User created with ID:", userId);

    console.log("2. Logging in as the confirmed user using anon client...");
    const { data: signInData, error: signInError } = await anonClient.auth.signInWithPassword({
        email,
        password
    });

    if (signInError) {
        console.error("Sign in failed:", signInError.message);
        // Clean up
        await serviceClient.auth.admin.deleteUser(userId);
        return;
    }

    console.log("Sign in successful. Authenticated User ID:", signInData.user.id);

    console.log("3. Inserting testimonial as the authenticated user...");
    const { data: insertData, error: insertError } = await anonClient.from('testimonials').insert([{
        name: 'Test Confirmed User',
        role: 'Bhakti Practitioner',
        content: 'Bhakti yoga changed my life!',
        rating: 5,
        user_id: userId
    }]).select();

    if (insertError) {
        console.error("Testimonial insertion failed:", insertError);
    } else {
        console.log("Testimonial insertion succeeded! Inserted row:", insertData);
        
        // Clean up testimonial
        await serviceClient.from('testimonials').delete().eq('id', insertData[0].id);
        console.log("Cleaned up testimonial.");
    }

    // Clean up user
    await serviceClient.auth.admin.deleteUser(userId);
    console.log("Cleaned up user.");
}

run();
