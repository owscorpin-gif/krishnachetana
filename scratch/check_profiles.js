const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
    console.log("Fetching profiles...");
    const { data, error } = await supabase.from('profiles').select('*').limit(5);
    if (error) {
        console.error("Error:", error.message);
    } else {
        console.log("Profiles:", data);
    }
}
run();
