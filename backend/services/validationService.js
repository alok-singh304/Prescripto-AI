"use strict";

/**
 * validationService.js
 * Analyzes prescription data to detect missing fields and potential authenticity issues.
 */

function checkAuthenticity(data) {
  const warnings = [];
  let isValid = true;

  // 1. Check Doctor Name
  if (!data.doctor_name || data.doctor_name.trim().length === 0) {
    warnings.push("Missing doctor's name.");
    isValid = false;
  } else if (data.doctor_name.length < 3) {
    warnings.push("Doctor's name seems suspiciously short.");
  }

  // 2. Check Doctor Registration/License Number
  // Assuming the LLM extracts it or we check the notes
  const regNum = data.doctor_registration_number || "";
  if (!regNum || regNum.trim().length === 0) {
    warnings.push("Missing doctor's registration or license number.");
    isValid = false;
  } else {
    // Basic regex: looking for alphanumeric sequence (usually state code + numbers)
    const validRegFormat = /^[A-Za-z0-9\-\/]{4,20}$/;
    if (!validRegFormat.test(regNum.replace(/\s+/g, ''))) {
      warnings.push("Doctor's registration number format appears invalid.");
    }
  }

  // 3. Check Date Validity
  if (!data.date || data.date.trim().length === 0) {
    warnings.push("Missing prescription date.");
    isValid = false;
  }

  // 4. Missing Critical Fields (Patient Name, Medicines)
  if (!data.patient_name || data.patient_name.trim().length === 0) {
    warnings.push("Missing patient name.");
    isValid = false;
  }
  
  if (!data.medicines || data.medicines.length === 0) {
    warnings.push("No medicines found on the prescription.");
    isValid = false;
  }

  return {
    isValid,
    warnings
  };
}

module.exports = { checkAuthenticity };
