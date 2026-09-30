const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://ijcbsuacfhufteilpqtn.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlqY2JzdWFjZmh1ZnRlaWxwcXRuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MjEwNzA3MiwiZXhwIjoyMDg3NjgzMDcyfQ.gUVZH7lQsiBg3eCaKstANPY2x2CcMDWlIseZpb-lU2Q';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function testQueries() {
    console.log("--- Testing Categories Query ---");
    try {
        const { data, error } = await supabase
            .from('categories')
            .select('*');
        if (error) throw error;
        console.log(`Categories count: ${data?.length || 0}`);
        console.log("Categories:", JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("Categories Query failed:", err);
    }

    console.log("\n--- Testing Courses Query ---");
    try {
        const { data, error } = await supabase
            .from('courses')
            .select('*, categories(name, slug)');
        if (error) throw error;
        console.log(`Courses count: ${data?.length || 0}`);
        console.log("Courses:", JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("Courses Query failed:", err);
    }

    console.log("\n--- Testing Testimonials Query ---");
    try {
        const { data, error } = await supabase
            .from('testimonials')
            .select('*');
        if (error) throw error;
        console.log(`Testimonials count: ${data?.length || 0}`);
        console.log("Testimonials:", JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("Testimonials Query failed:", err);
    }
}

testQueries();
