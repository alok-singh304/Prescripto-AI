"use strict";

const { createClient } = require("@supabase/supabase-js");

let supabase = null;

function getSupabase() {
  if (supabase) return supabase;

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseKey === "your_supabase_anon_key_here") {
    console.warn("⚠️   Supabase credentials not configured properly in .env!");
  }

  supabase = createClient(
    supabaseUrl || "https://placeholder.supabase.co", 
    supabaseKey || "placeholder-key"
  );
  
  console.log("🗄️   Supabase client initialized");
  return supabase;
}

async function testConnection() {
  try {
    const client = getSupabase();
    // Simple ping to check if connected/authorized
    const { error } = await client.from("prescriptions").select("id").limit(1);
    if (error && error.code !== '42P01') { // 42P01 is table does not exist
      throw error;
    }
    console.log("✅  Supabase connection verified");
    return true;
  } catch (err) {
    console.warn(`⚠️   Supabase connection error: ${err.message}`);
    return false;
  }
}

module.exports = { getSupabase, testConnection };
