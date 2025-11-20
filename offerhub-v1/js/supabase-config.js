// Replace with your Supabase project details
const SUPABASE_URL = 'https://fuqfngbsfhgfbiwrkstp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1cWZuZ2JzZmhnZmJpd3Jrc3RwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2MjE4MDQsImV4cCI6MjA3OTE5NzgwNH0.vho-s_Sn7qCV3iXxgbXev6xHjn_g_fj6yeUbUMBT2PI';

// Create Supabase client using the global supabase object from CDN
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Make it available globally
window.supabaseClient = supabaseClient;
