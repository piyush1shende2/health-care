// Funeral & memorial content. Configurable data: add traditions, regions and providers here without touching page code.
// IMPORTANT: religious content is DRAFT. It must be reviewed by qualified, representative advisors before publication.
// Nothing here claims one practice applies to every member of a faith. Where unsure, families are told to confirm.
export const REVIEW_NOTE = "Draft guidance. Practices differ by denomination, region, community and family. Please confirm with your chosen religious leader, community authority or local service provider. This content has not yet been reviewed by representative advisors.";

export const TRADITIONS = [
  { id: "hindu", name: "Hindu traditions", common: "Cremation is common, and some communities and regions follow burial.", who: "Family priest or community elder", notes: "Rituals, timing and who performs them vary widely by region, community and sect." },
  { id: "muslim", name: "Muslim traditions", common: "Burial is customary, and communities often arrange it without long delay.", who: "Local imam or mosque / community committee", notes: "Preparation and prayers are usually coordinated by the community. Confirm local arrangements and burial ground." },
  { id: "christian", name: "Christian traditions", common: "Burial is common. Cremation is accepted in many denominations.", who: "Pastor, priest or church office", notes: "Practice varies between Catholic, Protestant, Orthodox and other churches. The church usually helps plan the service." },
  { id: "sikh", name: "Sikh traditions", common: "Cremation is customary.", who: "Granthi or gurdwara committee", notes: "The gurdwara or community usually helps with the ceremony and prayers." },
  { id: "buddhist", name: "Buddhist traditions", common: "Varies by school and region.", who: "Monk or community leader", notes: "Confirm preferences with your community. Arrangements differ across traditions." },
  { id: "jain", name: "Jain traditions", common: "Varies by community. Confirm with your community.", who: "Community leader or trust", notes: "Ask your community or trust about customs and facilities." },
  { id: "jewish", name: "Jewish traditions", common: "Burial is customary, and communities often arrange it promptly.", who: "Rabbi or community burial society", notes: "The community is small in many places. Contact the nearest synagogue or community body early." },
  { id: "tribal", name: "Indigenous and tribal traditions", common: "Highly varied by community.", who: "Village elders or community leaders", notes: "Customs are local and specific. Ask the community. Do not assume." },
  { id: "other", name: "Other faiths and communities", common: "Please tell us about your tradition and we will help you find the right contact.", who: "Your community representative", notes: "Add your community's practices as configurable content." },
  { id: "secular", name: "Secular or personal arrangement", common: "Burial, cremation or another dignified arrangement that suits the family.", who: "Family and the service provider", notes: "You can design a personal farewell. No religious identity is needed." },
];

export const ARRANGEMENTS = ["Burial", "Cremation", "Another culturally appropriate arrangement", "Family consultation needed"];

// Immediate steps by situation. Procedures differ by state and municipality, so confirm locally.
export const SITUATIONS = [
  { id: "hospital", name: "Death in a hospital", steps: ["The hospital staff will confirm the death and can explain the paperwork. Ask which documents they will issue and how to collect them.", "Ask the hospital about the medical certificate of cause of death and how long it takes.", "Tell close family. Decide who will be the main contact.", "Ask about the hospital mortuary and how the body can be released, and what ID is needed."] },
  { id: "home", name: "Death at home (expected)", steps: ["Call the family doctor or treating doctor. A doctor must confirm the death and advise on the medical certificate.", "If you cannot reach a doctor, call the nearest hospital or health centre for guidance.", "Do not move the body until the doctor has confirmed death and advised you, if there is any doubt."] },
  { id: "rural", name: "Death in a rural or remote place", steps: ["Contact the nearest health worker, primary health centre or doctor. The local ASHA or ANM may know the process.", "Inform the village head or panchayat, who can guide on registration and local arrangements.", "If transport is needed, ask the health centre about ambulance or mortuary van options, and use 108 / 102 where available."] },
  { id: "unexpected", name: "Unexpected, suspicious or unattended death", urgent: true, steps: ["Call 112 or the police on 100 immediately.", "Do not move, wash or disturb the body or the place, unless needed to save life.", "Police and doctors may have to carry out legal procedures such as a post-mortem. Follow their instructions.", "Keep ID and any medical papers ready."] },
  { id: "outside", name: "Death outside your home state", steps: ["Inform the local police station or hospital where the death happened.", "Ask the hospital or authority which documents are needed to move the body, and whether a transport permission is required.", "Contact a service provider experienced in inter-state transport, and keep copies of all papers."] },
  { id: "legal", name: "Death requiring police or legal procedures", urgent: true, steps: ["Accidents, suspected foul play, deaths in custody and some other cases need police and legal steps before release of the body.", "Ask the investigating officer which papers are needed and how long the process will take.", "A lawyer or legal aid service can help families who are unsure."] },
];

export const DOCS = [
  { t: "Medical certificate of cause of death", by: "Issued by a doctor or hospital", d: "Ask the treating doctor or hospital. It is usually needed to register the death." },
  { t: "Death registration and death certificate", by: "Issued by the local registrar (municipal body or panchayat)", d: "Deaths are generally to be reported to the local registrar within the time limit under the Registration of Births and Deaths Act, 1969, which is 21 days in general. Confirm the current time limit, form and fee with your local registrar." },
  { t: "Cremation or burial permission", by: "Municipal body or the facility, where required", d: "Requirements differ by city and facility. Ask the cremation ground, cemetery or municipal office what they need." },
  { t: "Transport papers", by: "Hospital, police or local authority, where required", d: "Needed in some cases, especially for inter-state or special transport. Ask the hospital or provider." },
  { t: "Insurance, pension, bank and other notifications", by: "Each organisation", d: "Notify insurers, pension offices, banks and employers. Each has its own process. Keep several certified copies of the death certificate." },
];
export const DOC_NOTE = "This is guidance only. This app never issues a death certificate or any legal permission. Always get official documents from the authority that issues them.";

export const CHECKLIST = {
  base: ["Confirm death with a doctor and get the medical certificate", "Inform close family and decide a main contact", "Choose or confirm the type of arrangement", "Contact a religious or community representative (if wanted)", "Choose a facility (crematorium or cemetery) and confirm date and time", "Arrange transport", "Register the death and apply for the death certificate", "Keep ID, medical papers and contact numbers together", "Plan the ceremony and who will attend", "Plan a remembrance (if wanted)"],
  Cremation: ["Ask the crematorium about booking, timing and what documents they need", "Plan for collection of ashes, if wanted"],
  Burial: ["Ask the cemetery about plot availability, timing and what documents they need", "Plan for a grave marker, if wanted"],
  "Family consultation needed": ["Hold a family discussion and note each person's wishes"],
};

// SAMPLE providers only. Not real, no real availability, no reviews. A live product lists only verified providers.
export const PROVIDER_CATS = ["Funeral services", "Cremation", "Burial", "Religious officiants", "Mortuary and transport", "Supporting services", "Grief support"];
export const PROVIDERS = [
  { id: "P1", name: "Sample Funeral Organiser", cat: "Funeral services", type: "Private provider", area: "Sample city", lang: "English, Hindi" },
  { id: "P2", name: "Sample Municipal Crematorium", cat: "Cremation", type: "Government facility", area: "Sample city", lang: "Hindi, Marathi" },
  { id: "P3", name: "Sample Community Cemetery", cat: "Burial", type: "Community organisation", area: "Sample city", lang: "English" },
  { id: "P4", name: "Sample Mortuary Van Service", cat: "Mortuary and transport", type: "Private provider", area: "Sample district", lang: "Hindi" },
  { id: "P5", name: "Sample Community Officiant", cat: "Religious officiants", type: "Independent professional", area: "Sample city", lang: "English", note: "Religious authority is verified by an administrator, never from a profile description." },
  { id: "P6", name: "Sample Flowers and Supplies", cat: "Supporting services", type: "Private provider", area: "Sample city", lang: "English, Hindi" },
];
export const SAMPLE_NOTE = "These are sample listings, not real providers. No availability, prices or reviews are shown because none are real. In the live product, only providers verified by an administrator appear, with real quotations and genuine reviews.";
