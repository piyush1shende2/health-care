// Emergency & helpline numbers for India.
// scope: "all" = works across India · "most" = most states/UTs · "state" = depends on your state/district · "dept" = specific agency
// Numbers were cross-checked against several public sources (Dec 2026). Services change numbers: if one does not connect, dial 112.
// Government/agency websites are the final authority, so keep this file in step with them.
export const REVIEWED = "December 2026";

export const HELPLINE_GROUPS = [
  "Emergency", "Women & children", "Elders & disability", "Health & mental health",
  "Accidents & travel", "Disaster & safety", "Crime & fraud",
];

export const HELPLINES = [
  { id: "112", n: "112", name: "National Emergency Number (ERSS)", group: "Emergency", scope: "all", hours: "24×7", top: true,
    d: "One number for police, fire, ambulance, women and child emergencies. Free from any phone. The “112 India” app has an SOS button." },
  { id: "100", n: "100", name: "Police", group: "Emergency", scope: "all", hours: "24×7", top: true, d: "Crime, theft, violence, missing persons. Also reachable through 112 in many states." },
  { id: "101", n: "101", name: "Fire brigade", group: "Emergency", scope: "all", hours: "24×7", top: true, d: "Fires, rescue from collapsed buildings or trapped vehicles." },
  { id: "102", n: "102", name: "Ambulance (patient transport)", group: "Emergency", scope: "most", hours: "24×7", top: true, d: "Free patient transport in many states, mainly for pregnant women and infants. In some states it is the main ambulance number." },
  { id: "108", n: "108", name: "Emergency ambulance", group: "Emergency", scope: "most", hours: "24×7", top: true, d: "Accidents, trauma and life-threatening medical emergencies in most states and UTs." },

  { id: "181", n: "181", name: "Women Helpline", group: "Women & children", scope: "most", hours: "24×7", top: true, d: "Women in distress, domestic violence, harassment. Linked to 112. Not available in every state." },
  { id: "1091", n: "1091", name: "Women Helpline (police)", group: "Women & children", scope: "state", hours: "24×7", d: "Run by state police and varies by state. If it does not connect, use 112 or 181." },
  { id: "1098", n: "1098", name: "Childline", group: "Women & children", scope: "all", hours: "24×7", top: true, d: "Any child in need of care and protection: abuse, child labour, missing or abandoned children." },
  { id: "ncw", n: "7827170170", name: "NCW Women Helpline (WhatsApp / call)", group: "Women & children", scope: "dept", hours: "See NCW website", d: "National Commission for Women helpline. Listed by public sources; confirm on the NCW website." },

  { id: "14567", n: "14567", name: "Elderline (senior citizens)", group: "Elders & disability", scope: "all", hours: "8 am – 8 pm, all days", d: "Help, information and support for senior citizens, including abuse or abandonment." },
  { id: "14456", n: "14456", name: "Helpline for persons with disabilities", group: "Elders & disability", scope: "dept", hours: "See DEPwD website", d: "Listed by public sources; confirm on the Department of Empowerment of Persons with Disabilities website." },

  { id: "14416", n: "14416", alt: "18008914416", name: "Tele-MANAS (mental health)", group: "Health & mental health", scope: "all", hours: "24×7", top: true, d: "Free, confidential counselling in many languages. Also reachable on 1800-89-14416. Government of India programme." },
  { id: "kiran", n: "18005990019", name: "KIRAN mental health rehabilitation helpline", group: "Health & mental health", scope: "dept", hours: "24×7", d: "Toll-free mental health support. Listed by public sources; Tele-MANAS (14416) is the main national line." },
  { id: "104", n: "104", name: "State health helpline", group: "Health & mental health", scope: "state", hours: "Varies", d: "Health advice and information in many states. Services differ by state." },
  { id: "14555", n: "14555", name: "Ayushman Bharat (PM-JAY) helpline", group: "Health & mental health", scope: "dept", hours: "See PM-JAY website", d: "Health insurance eligibility, hospital queries and reporting fraud or abuse." },
  { id: "poison", n: "1800116117", name: "AIIMS poison information (National Poisons Information Centre)", group: "Health & mental health", scope: "dept", hours: "Confirm hours", d: "Advice after poisoning or overdose. Listed by public sources; confirm on the AIIMS website. For an emergency call 108 / 112 first." },
  { id: "1097", n: "1097", name: "National AIDS helpline", group: "Health & mental health", scope: "dept", hours: "Confirm hours", d: "Information and counselling on HIV/AIDS. Listed by public sources." },

  { id: "1073", n: "1073", name: "Road accident / traffic emergency", group: "Accidents & travel", scope: "dept", hours: "24×7", d: "National highway accident and traffic emergencies. For injuries call 108 or 112 first." },
  { id: "1033", n: "1033", name: "NHAI highway helpline", group: "Accidents & travel", scope: "dept", hours: "24×7", d: "Breakdowns, accidents and relief on National Highways." },
  { id: "139", n: "139", name: "Railway enquiry and help", group: "Accidents & travel", scope: "dept", hours: "24×7", d: "Train enquiries and railway help." },
  { id: "182", n: "182", name: "Railway Protection Force helpline", group: "Accidents & travel", scope: "dept", hours: "24×7", d: "Safety and security on trains and at stations." },
  { id: "1363", n: "1363", name: "Tourist helpline", group: "Accidents & travel", scope: "dept", hours: "See tourism website", d: "Help for tourists. Listed by public sources." },

  { id: "1078", n: "1078", name: "NDMA disaster helpline", group: "Disaster & safety", scope: "dept", hours: "24×7", d: "National Disaster Management Authority control room." },
  { id: "1070", n: "1070", name: "State disaster control room", group: "Disaster & safety", scope: "state", hours: "24×7", d: "State-level disaster helpline in several states." },
  { id: "1077", n: "1077", name: "District disaster control room", group: "Disaster & safety", scope: "state", hours: "24×7", d: "District collector control room for floods, cyclones, earthquakes and other disasters." },
  { id: "1906", n: "1906", name: "LPG gas leak emergency", group: "Disaster & safety", scope: "dept", hours: "24×7", d: "Report a gas leak. First open windows, switch off the regulator, avoid flames and switches." },

  { id: "1930", n: "1930", name: "Cyber crime / financial fraud", group: "Crime & fraud", scope: "all", hours: "24×7", d: "Report UPI, card or online banking fraud quickly. Also report at cybercrime.gov.in." },
];

export const SCOPE_LABEL = {
  all: "Works across India", most: "Most states / UTs", state: "Depends on your state", dept: "Specific agency",
};

export const callHref = (n) => `tel:${String(n).replace(/\s|-/g, "")}`;
export const pretty = (n) => (/^1800\d{6,7}$/.test(n) ? `${n.slice(0, 4)}-${n.slice(4, 7)}-${n.slice(7)}` : n);
