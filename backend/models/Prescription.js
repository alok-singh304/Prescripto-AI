"use strict";

const { v4: uuidv4 } = require("uuid");
const { getSupabase } = require("../db/connection");

function parseDate(d) {
  if (!d) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  
  const match = d.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (match) {
    let [_, day, month, year] = match;
    if (year.length === 2) year = '20' + year;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return null;
}

async function create(data) {
  const id = uuidv4();
  const supabase = getSupabase();
  
  const safeDate = parseDate(data.date);

  const { error } = await supabase
    .from('prescriptions')
    .insert([
      {
        id,
        patient_name: data.patient_name,
        doctor_name: data.doctor_name || null,
        date: safeDate,
        medicines: data.medicines || [],
        notes: data.notes || null,
        confidence: data.confidence || 'low',
        raw_ocr_text: data.raw_ocr_text || null,
        image_path: data.image_path || null,
        insights: data.insights || null // New field for medical insights
      }
    ]);

  if (error) throw new Error(`Supabase Insert Error: ${error.message}`);
  return id;
}

async function findAll() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('prescriptions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Supabase Select Error: ${error.message}`);
  return data;
}

async function findById(id) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('prescriptions')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw new Error(`Supabase Select Error: ${error.message}`);
  }
  return data;
}

async function update(id, dataToUpdate) {
  const supabase = getSupabase();
  
  // Only allow certain fields
  const allowed = ["patient_name", "doctor_name", "date", "medicines", "notes", "confidence", "insights"];
  const updatePayload = {};
  
  for (const key of allowed) {
    if (dataToUpdate[key] !== undefined) {
      if (key === 'date') {
        updatePayload[key] = parseDate(dataToUpdate[key]);
      } else {
        updatePayload[key] = dataToUpdate[key];
      }
    }
  }

  if (Object.keys(updatePayload).length === 0) return false;

  const { data, error } = await supabase
    .from('prescriptions')
    .update(updatePayload)
    .eq('id', id)
    .select();

  if (error) throw new Error(`Supabase Update Error: ${error.message}`);
  return data && data.length > 0;
}

async function findByPatientName(name) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('prescriptions')
    .select('*')
    .ilike('patient_name', name)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Supabase Select Error: ${error.message}`);
  return data;
}

module.exports = { create, findAll, findById, update, findByPatientName };
