const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    console.error("Missing environment variables. Please run with --env-file=.env.local");
    process.exit(1);
}

// Client with anon key (simulating unauthenticated client)
const anonClient = createClient(supabaseUrl, supabaseAnonKey);

// Client with service key (bypasses RLS)
const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
    // 1. Try to insert with anon client (unauthenticated)
    console.log("Trying to insert with unauthenticated anon client...");
    const { data: anonData, error: anonError } = await anonClient.from('testimonials').insert([{
        name: 'Test Anon User',
        role: 'Spiritual Seeker',
        content: 'This is a test testimonial from unauthenticated anon client.',
        rating: 5
    }]).select();

    if (anonError) {
        console.log("Anon insert failed (as expected due to RLS):", anonError.message);
    } else {
        console.log("Anon insert succeeded unexpectedly!", anonData);
    }

    // 2. Try to insert with service role
    console.log("\nTrying to insert with service role...");
    const { data: serviceData, error: serviceError } = await serviceClient.from('testimonials').insert([{
        name: 'Test Service User',
        role: 'Spiritual Seeker',
        content: 'This is a test testimonial from service role client.',
        rating: 5
    }]).select();

    if (serviceError) {
        console.error("Service role insert failed:", serviceError.message);
    } else {
        console.log("Service role insert succeeded!", serviceData);
        
        // Clean it up
        const { error: deleteError } = await serviceClient.from('testimonials').delete().eq('id', serviceData[0].id);
        if (deleteError) {
            console.error("Cleanup failed:", deleteError.message);
        } else {
            console.log("Cleanup succeeded.");
        }
    }
}

run();
