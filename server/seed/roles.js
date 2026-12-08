// Default role catalogue. Seeded once into the database; afterwards it is edited from the Admin panel.
// A role slug appears once even when the brief lists it under several categories (first category wins).

export const CATEGORIES = [
  ["healthcare", "Healthcare and Medical", "stethoscope", ["Patient","Parent/Guardian","Caregiver","General Physician","Specialist Doctor","Surgeon","Dentist","Cardiologist","Paediatrician","Gynaecologist","Psychiatrist","Psychologist","Nurse","Midwife","Pharmacist","Physiotherapist","Dietitian","Radiologist","Laboratory Technician","Paramedic","Medical Researcher","Medical Educator","Community Health Worker"]],
  ["education", "Medical Education", "graduation", ["Medical Student","Nursing Student","Pharmacy Student","Physiotherapy Student","Medical College Representative","Training Institute Representative","Internship Provider","Healthcare Recruiter"]],
  ["organisations", "Healthcare Organisations", "hospital", ["Hospital Representative","Hospital Administrator","Clinic Owner","Clinic Administrator","Diagnostic Centre Representative","Laboratory Representative","Blood Bank Representative","Rehabilitation Centre Representative","Home Healthcare Provider"]],
  ["emergency", "Emergency Services", "siren", ["Ambulance Driver","Ambulance Crew","Ambulance Service Administrator","Firefighter","Fire Service Administrator","Police Personnel","Disaster Response Volunteer","Emergency Coordinator","Rescue Team Member"]],
  ["rural", "Rural and Tribal Community", "village", ["Village Community Coordinator","Document Assistance Operator","Tribal Area Coordinator","Field Verification Officer","District Coordinator","Village Service Centre Operator","Mobile Health Camp Volunteer"]],
  ["fitness", "Fitness and Wellbeing", "dumbbell", ["Fitness Enthusiast","Certified Fitness Trainer","Yoga Instructor","Wellness Coach","Nutrition Professional","Rehabilitation Professional","Fitness Centre Owner"]],
  ["donation", "Organ and Tissue Donation", "heart", ["Organ Donor","Tissue Donor","Donation Awareness Volunteer","Organ Donation Organisation Representative","Authorised Donation Centre Representative"]],
  ["funeral", "Funeral and Memorial Services", "flower", ["Funeral Service Provider","Funeral Director","Crematorium Administrator","Cemetery Administrator","Mortuary Service Provider","Religious Service Representative","Memorial Service Provider","Grief Counsellor"]],
  ["business-med", "Medicine and Healthcare Business", "pill", ["Retail Pharmacist","Medicine Distributor","Pharmaceutical Manufacturer","Medical Equipment Supplier","Medical Equipment Rental Provider","Surgical Equipment Supplier","Oxygen Supplier","Healthcare Logistics Provider"]],
  ["community", "Donors and Community", "droplet", ["Blood Donor","Plasma Donor","Medical Volunteer","NGO Representative","Charity Representative","Community Volunteer","Patient Support Group Representative"]],
  ["insurance-govt", "Insurance and Government", "shield", ["Insurance Agent","Insurance Company Representative","TPA Representative","Government Department Representative","Municipal Representative","Healthcare Consultant","Medical Association Representative"]],
  ["investment", "Business and Investment", "briefcase", ["Healthcare Startup Founder","Angel Investor","Venture Capital Representative","Hospital Investor","Healthcare Entrepreneur","Franchise Owner"]],
  ["general", "General", "users", ["Healthcare Researcher","Healthcare Content Creator","Healthcare Technology Professional","General Community Member"]],
];

export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const F = (key, label, type = "text", required = true, options) => ({ key, label, type, required, ...(options ? { options } : {}) });
const YEARS = F("experience_years", "Years of experience", "number", true);

// Onboarding templates: different roles ask for different things (a patient is never asked for credentials).
export const TEMPLATES = {
  patient: { verify: false, docs: [], perms: ["patient.records.own", "patient.appointments"],
    fields: [F("emergency_contact_name", "Emergency contact name", "text", false), F("emergency_contact_phone", "Emergency contact phone", "tel", false)] },
  guardian: { verify: false, docs: [], perms: ["guardian.manage_dependents"],
    fields: [F("relation", "Relationship to the person you care for"), F("dependents", "Number of people you care for", "number", false)] },
  doctor: { verify: true, perms: ["clinical.consult", "clinical.prescribe", "clinical.view_shared_records"],
    docs: ["Medical registration certificate", "Degree certificate", "Government photo ID"],
    fields: [F("qualification", "Medical qualification"), F("specialisation", "Specialisation"), F("registration_number", "Registration number"),
      F("registration_council", "Registration council"), YEARS, F("workplace", "Workplace")] },
  allied: { verify: true, perms: ["clinical.assist", "clinical.view_shared_records"],
    docs: ["Registration or licence certificate", "Qualification certificate", "Government photo ID"],
    fields: [F("qualification", "Qualification"), F("registration_number", "Registration / licence number"), F("registration_body", "Registering body"), YEARS, F("workplace", "Workplace", "text", false)] },
  academic: { verify: true, perms: ["education.publish", "education.mentor"],
    docs: ["Institutional ID or appointment letter"],
    fields: [F("institution", "Institution"), F("area", "Area of work"), F("qualification", "Highest qualification")] },
  student: { verify: true, perms: ["education.student_resources"],
    docs: ["Student ID card or bonafide certificate"],
    fields: [F("college", "College"), F("course", "Course"), F("year_of_study", "Year of study", "number"), F("student_id", "Student identification number")] },
  org: { verify: true, perms: ["org.manage_listing", "org.manage_members"],
    docs: ["Organisation registration certificate", "Authorisation letter"],
    fields: [F("organisation_name", "Organisation name"), F("organisation_registration", "Organisation registration details"), F("position", "Your position"), F("branch", "Branch", "text", false)] },
  fitness_pro: { verify: true, perms: ["fitness.offer_services"],
    docs: ["Certification document"],
    fields: [F("certifications", "Certifications", "textarea"), YEARS, F("services", "Services offered", "textarea"), F("location", "Location"), F("qualifications", "Qualifications", "text", false)] },
  fitness_user: { verify: false, docs: [], perms: ["fitness.personal"], fields: [F("goals", "Your goals", "textarea", false)] },
  donor_organ: { verify: false, docs: [], perms: ["donation.pledge.own"],
    fields: [F("donation_preferences", "Donation preferences", "select", true, ["Organs and tissues", "Organs only", "Tissues only", "Undecided"]),
      F("consent_declaration", "I declare this is my own voluntary pledge and I understand it is not an official registration", "checkbox"),
      F("pledge_reference", "Official pledge reference (if you have one)", "text", false)] },
  donor_blood: { verify: false, docs: [], perms: ["blood.donor.own"],
    fields: [F("blood_group", "Blood group", "select", true, ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Not sure"]),
      F("donation_preferences", "Donation preferences", "text", false), F("availability", "Voluntary availability", "text"),
      F("contact_preference", "Preferred contact method", "select", true, ["Mobile", "Email"]), F("safety_information", "Relevant safety information", "textarea", false)] },
  volunteer: { verify: false, docs: [], perms: ["community.volunteer"], fields: [F("availability", "Availability", "text", false), F("skills", "Skills", "text", false)] },
  business: { verify: true, perms: ["business.list_services"],
    docs: ["Business registration document", "Licence or permit"],
    fields: [F("business_name", "Business name"), F("service_category", "Service category"), F("location", "Location"), F("operating_hours", "Operating hours"), F("licence_number", "Licence number", "text", false)] },
  emergency: { verify: true, perms: ["emergency.respond"],
    docs: ["Official ID or authorisation letter"],
    fields: [F("service_organisation", "Service / organisation"), F("designation", "Designation"), F("employee_id", "Employee / badge ID"), F("base_location", "Base location")] },
  rural: { verify: true, perms: ["rural.coordinate"],
    docs: ["Authorisation letter or official ID"],
    fields: [F("area_covered", "Area covered"), F("authority", "Organisation or authority"), F("designation", "Designation")] },
  venture: { verify: false, docs: [], perms: ["business.network.post"],
    fields: [F("venture", "Venture or organisation", "text", false), F("focus_area", "Focus area"), F("website", "Website", "text", false)] },
  investor: { verify: true, perms: ["business.network.post", "business.network.invest"],
    docs: ["Identity or investor registration proof"],
    fields: [F("firm", "Firm or fund"), F("focus_area", "Focus area"), F("website", "Website", "text", false)] },
  licensed_agent: { verify: true, perms: ["insurance.advise"],
    docs: ["Agent licence"], fields: [F("licence_number", "Licence number"), F("company", "Company"), YEARS] },
  general: { verify: false, docs: [], perms: ["community.basic"], fields: [F("interest", "Area of interest", "text", false)] },
};

const T = (t, slugs) => Object.fromEntries(slugs.map((s) => [s, t]));
export const TEMPLATE_BY_SLUG = {
  ...T("patient", ["patient"]), ...T("guardian", ["parent-guardian", "caregiver"]),
  ...T("doctor", ["general-physician", "specialist-doctor", "surgeon", "dentist", "cardiologist", "paediatrician", "gynaecologist", "psychiatrist", "radiologist"]),
  ...T("allied", ["psychologist", "nurse", "midwife", "pharmacist", "physiotherapist", "dietitian", "laboratory-technician", "paramedic", "grief-counsellor"]),
  ...T("academic", ["medical-researcher", "medical-educator"]),
  ...T("student", ["medical-student", "nursing-student", "pharmacy-student", "physiotherapy-student"]),
  ...T("org", ["medical-college-representative", "training-institute-representative", "internship-provider", "healthcare-recruiter", "hospital-representative", "hospital-administrator", "clinic-owner", "clinic-administrator", "diagnostic-centre-representative", "laboratory-representative", "blood-bank-representative", "rehabilitation-centre-representative", "home-healthcare-provider", "ambulance-service-administrator", "fire-service-administrator", "fitness-centre-owner", "organ-donation-organisation-representative", "authorised-donation-centre-representative", "crematorium-administrator", "cemetery-administrator", "ngo-representative", "charity-representative", "patient-support-group-representative", "insurance-company-representative", "tpa-representative", "government-department-representative", "municipal-representative", "medical-association-representative"]),
  ...T("emergency", ["ambulance-driver", "ambulance-crew", "firefighter", "police-personnel", "emergency-coordinator", "rescue-team-member"]),
  ...T("rural", ["community-health-worker", "village-community-coordinator", "document-assistance-operator", "tribal-area-coordinator", "field-verification-officer", "district-coordinator", "village-service-centre-operator"]),
  ...T("fitness_pro", ["certified-fitness-trainer", "yoga-instructor", "wellness-coach", "nutrition-professional", "rehabilitation-professional"]),
  ...T("fitness_user", ["fitness-enthusiast"]), ...T("donor_organ", ["organ-donor", "tissue-donor"]), ...T("donor_blood", ["blood-donor", "plasma-donor"]),
  ...T("volunteer", ["donation-awareness-volunteer", "disaster-response-volunteer", "mobile-health-camp-volunteer", "medical-volunteer", "community-volunteer"]),
  ...T("business", ["funeral-service-provider", "funeral-director", "mortuary-service-provider", "religious-service-representative", "memorial-service-provider", "retail-pharmacist", "medicine-distributor", "pharmaceutical-manufacturer", "medical-equipment-supplier", "medical-equipment-rental-provider", "surgical-equipment-supplier", "oxygen-supplier", "healthcare-logistics-provider"]),
  ...T("venture", ["healthcare-startup-founder", "healthcare-entrepreneur", "franchise-owner", "healthcare-consultant"]),
  ...T("investor", ["angel-investor", "venture-capital-representative", "hospital-investor"]),
  ...T("licensed_agent", ["insurance-agent"]),
  ...T("general", ["healthcare-researcher", "healthcare-content-creator", "healthcare-technology-professional", "general-community-member"]),
};

export const DESCRIPTIONS = {
  patient: "Find care, keep your own records and manage appointments.",
  "organ-donor": "Record your voluntary pledge. Official registration is done with the authorised body.",
  "blood-donor": "Offer to donate blood when someone nearby needs it.",
};
