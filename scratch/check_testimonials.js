const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing environment variables. Please run with --env-file=.env.local");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
    console.log("Checking testimonials table in Supabase...");
    const { data, error } = await supabase.from('testimonials').select('*').limit(1);
    
    if (error) {
        console.log("Error querying testimonials table:", error.message);
        console.log("Code:", error.code);
    } else {
        console.log("Testimonials table exists. Sample data:", data);
    }
}

run();
