const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://ijcbsuacfhufteilpqtn.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlqY2JzdWFjZmh1ZnRlaWxwcXRuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MjEwNzA3MiwiZXhwIjoyMDg3NjgzMDcyfQ.gUVZH7lQsiBg3eCaKstANPY2x2CcMDWlIseZpb-lU2Q';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function analyzeErrors() {
    console.log("--- Fetching Recent System Errors ---");
    const { data, error } = await supabase
        .from('security_logs')
        .select('*')
        .eq('event_type', 'SYSTEM_ERROR')
        .order('created_at', { ascending: false })
        .limit(10);

    if (error) {
        console.error("Error fetching logs:", error);
        return;
    }

    if (!data || data.length === 0) {
        console.log("No System Errors found in recent logs.");
        return;
    }

    data.forEach((log, i) => {
        console.log(`\n[${i+1}] Error: ${log.metadata?.eventType || 'Unknown'}`);
        console.log(`Time: ${log.created_at}`);
        console.log(`IP: ${log.ip_address}`);
        console.log(`Message: ${log.metadata?.message || 'No message'}`);
        if (log.metadata?.lessonId) console.log(`Lesson ID: ${log.metadata.lessonId}`);
        console.log("Context:", JSON.stringify(log.metadata, null, 2));
        console.log("-----------------------------------");
    });
}

analyzeErrors();
