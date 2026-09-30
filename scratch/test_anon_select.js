const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing environment variables. Please run with --env-file=.env.local");
    process.exit(1);
}

const anonClient = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
    console.log("Fetching testimonials using anon client...");
    const { data, error } = await anonClient.from('testimonials').select('*');
    if (error) {
        console.error("Anon select failed:", error.message);
    } else {
        console.log("Anon select succeeded! Data:", data);
    }
}
run();
