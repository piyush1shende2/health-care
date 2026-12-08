// ALL DATA BELOW IS SAMPLE DATA FOR THE SIMULATION. Names and places are fictional.

export const PROVIDERS = [
  { id: "p1", name: "Dr. Asha Rao", type: "Doctor", speciality: "Cardiologist", city: "Nagpur", km: 3, verified: true, open: true, tags: ["heart", "cardiology"] },
  { id: "p2", name: "Dr. Imran Shaikh", type: "Doctor", speciality: "Paediatrician", city: "Nagpur", km: 5, verified: true, open: true, tags: ["child", "children", "kids", "paediatrics"] },
  { id: "p3", name: "Dr. Meena Joshi", type: "Doctor", speciality: "Gynaecologist", city: "Wardha", km: 22, verified: false, open: false, tags: ["women", "pregnancy"] },
  { id: "p4", name: "Sunrise Multispeciality Hospital", type: "Hospital", speciality: "24x7 emergency", city: "Nagpur", km: 4, verified: true, open: true, tags: ["icu", "emergency", "beds"] },
  { id: "p5", name: "Community Health Centre", type: "Hospital", speciality: "Government hospital", city: "Kamptee", km: 17, verified: true, open: true, tags: ["government", "rural"] },
  { id: "p6", name: "Precision Diagnostics", type: "Lab", speciality: "Pathology and imaging", city: "Nagpur", km: 2, verified: true, open: true, tags: ["blood test", "xray", "mri", "diagnostic"] },
  { id: "p7", name: "LifeLine Blood Bank", type: "Blood bank", speciality: "All groups", city: "Nagpur", km: 6, verified: true, open: true, tags: ["blood", "plasma"] },
  { id: "p8", name: "CareWell Pharmacy", type: "Pharmacy", speciality: "Medicine delivery", city: "Nagpur", km: 1, verified: true, open: true, tags: ["medicine", "delivery", "wheelchair"] },
  { id: "p9", name: "Dr. Rohan Patil", type: "Doctor", speciality: "General physician", city: "Hingna", km: 12, verified: false, open: true, tags: ["fever", "general"] },
  { id: "p10", name: "Village Service Centre", type: "Document centre", speciality: "Document assistance", city: "Saoner", km: 30, verified: true, open: true, tags: ["document", "aadhaar", "certificate", "village"] },
];

export const VEHICLES = [
  { id: "v1", name: "MH-31-AM-1001", kind: "BLS", crew: "Driver S. Kale + EMT", status: "Available" },
  { id: "v2", name: "MH-31-AM-2002", kind: "ALS", crew: "Driver P. More + Paramedic + Nurse", status: "Available" },
  { id: "v3", name: "MH-31-AM-3003", kind: "Neonatal", crew: "Driver R. Deshmukh + Neonatal nurse", status: "Offline" },
];

export const PRODUCTS = [
  { id: "m1", name: "Paracetamol 500 mg (10 tablets)", kind: "Medicine", price: 25, rx: false, vendor: "CareWell Pharmacy" },
  { id: "m2", name: "ORS sachets (pack of 5)", kind: "Medicine", price: 40, rx: false, vendor: "CareWell Pharmacy" },
  { id: "m3", name: "Amoxicillin 500 mg (10 capsules)", kind: "Medicine", price: 90, rx: true, vendor: "CareWell Pharmacy" },
  { id: "m4", name: "Digital BP monitor", kind: "Equipment", price: 1400, rx: false, vendor: "MediGear Suppliers" },
  { id: "m5", name: "Wheelchair (rental, per week)", kind: "Rental", price: 350, rx: false, vendor: "MediGear Suppliers" },
  { id: "m6", name: "Oxygen cylinder refill (10 L)", kind: "Oxygen", price: 600, rx: true, vendor: "AirLife Oxygen" },
  { id: "m7", name: "Glucometer strips (50)", kind: "Equipment", price: 650, rx: false, vendor: "MediGear Suppliers" },
  { id: "m8", name: "Insulin pen (as prescribed)", kind: "Medicine", price: 480, rx: true, vendor: "CareWell Pharmacy" },
];

export const DOC_TYPES = [
  "Birth registration", "Aadhaar-related guidance", "Ration card", "Ayushman Bharat enrolment",
  "Disability certificate", "Income certificate", "Domicile certificate", "Tribal / community certificate",
  "Death registration", "Lost or damaged document recovery",
];
export const DOC_STEPS = ["Details collected", "Documents checked", "Submitted to authority", "Authority review", "Issued by authority"];

export const JOBS = [
  { id: "j1", title: "Staff Nurse", org: "Sunrise Multispeciality Hospital", type: "Job", city: "Nagpur" },
  { id: "j2", title: "Laboratory Technician", org: "Precision Diagnostics", type: "Job", city: "Nagpur" },
  { id: "j3", title: "Community Health Worker", org: "Rural Care Trust", type: "Job", city: "Saoner" },
  { id: "j4", title: "Pharmacy Internship (3 months)", org: "CareWell Pharmacy", type: "Internship", city: "Nagpur" },
  { id: "j5", title: "Medical Records Intern", org: "Sunrise Multispeciality Hospital", type: "Internship", city: "Nagpur" },
  { id: "j6", title: "Physiotherapist", org: "Healing Hands Rehab", type: "Job", city: "Wardha" },
];
export const COURSES = [
  { id: "c1", title: "Basic Life Support (BLS) certification", by: "Sample Training Institute" },
  { id: "c2", title: "Community health worker refresher", by: "Rural Care Trust" },
  { id: "c3", title: "Medical coding fundamentals", by: "Sample Medical College" },
];

export const STARTUPS = [
  { id: "s1", name: "PulseLink", stage: "Seed", pitch: "Low-cost wearable vitals for rural clinics", ask: "Raising seed round" },
  { id: "s2", name: "MediRoute", stage: "Pre-seed", pitch: "Ambulance routing for tier-3 towns", ask: "Seeking pilot partners" },
  { id: "s3", name: "VaxTrack", stage: "Series A", pitch: "Vaccination record tracking for health workers", ask: "Open to strategic investors" },
  { id: "s4", name: "ClearScan AI", stage: "Seed", pitch: "Assistive X-ray screening for district hospitals", ask: "Seeking clinical advisors" },
];

export const CAMPS = [
  { id: "k1", name: "Child vaccination camp", place: "Saoner village hall", date: "2026-12-06" },
  { id: "k2", name: "Eye check-up camp", place: "Kamptee community centre", date: "2026-12-12" },
  { id: "k3", name: "Maternal health camp", place: "Hingna primary centre", date: "2026-12-19" },
  { id: "k4", name: "Blood donation drive", place: "Nagpur city hall", date: "2026-12-21" },
];
export const NGOS = [
  { id: "n1", name: "Rural Care Trust", programme: "Free health camps and medicine support" },
  { id: "n2", name: "Hope Foundation", programme: "Surgery sponsorship for children" },
  { id: "n3", name: "Elder Aid", programme: "Home visits for senior citizens" },
];

export const PEOPLE = [
  { id: "u1", name: "Dr. Asha Rao", role: "Cardiologist" },
  { id: "u2", name: "Sunrise Hospital desk", role: "Hospital" },
  { id: "u3", name: "CareWell Pharmacy", role: "Pharmacy" },
  { id: "u4", name: "Rural Care Trust", role: "NGO" },
];

export const RECORD_TYPES = ["Prescriptions", "Lab reports", "Vaccinations", "Identity documents"];
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const DONOR_FOR = {
  "A+": ["A+", "A-", "O+", "O-"], "A-": ["A-", "O-"], "B+": ["B+", "B-", "O+", "O-"], "B-": ["B-", "O-"],
  "AB+": BLOOD_GROUPS, "AB-": ["A-", "B-", "AB-", "O-"], "O+": ["O+", "O-"], "O-": ["O-"],
};
export const SEED_DONORS = [
  { id: "d1", name: "Sample Donor A", group: "O+", city: "Nagpur", available: true, sample: true },
  { id: "d2", name: "Sample Donor B", group: "B+", city: "Nagpur", available: true, sample: true },
  { id: "d3", name: "Sample Donor C", group: "O-", city: "Wardha", available: true, sample: true },
  { id: "d4", name: "Sample Donor D", group: "A+", city: "Nagpur", available: false, sample: true },
];
