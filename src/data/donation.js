// Organ & tissue donation education. Written conservatively. Review every item against NOTTO and your state's authorised sources
// before publishing, and record the review date. This is information, not legal or medical advice.
export const LAST_REVIEWED = "Draft: pending review by an authorised source";
export const OFFICIAL = [
  { name: "NOTTO: National Organ & Tissue Transplant Organisation", url: "https://notto.mohfw.gov.in", note: "National body under the Government of India. Use its website for the current pledge and registration process, and for state and regional contacts." },
];

export const EDU = [
  { q: "What is organ donation, and what is tissue donation?",
    a: ["Organ donation means giving an organ (such as a kidney, liver, heart, lung or pancreas) so that it can be transplanted into a person whose own organ has failed.",
        "Tissue donation means giving tissue such as corneas, skin, bone, heart valves or tendons. Tissues can often be donated in situations where organs cannot, and the time limits are different.",
        "Which organs or tissues can actually be used is decided by authorised medical teams at the time, not in advance."] },
  { q: "Donation after death and living donation",
    a: ["Deceased donation happens after death has been certified by the process required by law. Organ donation after death is possible only in specific situations, usually in hospital intensive care. Tissue donation is possible in a wider range of situations.",
        "Living donation means a person gives a kidney, or part of a liver, while alive. In India it is permitted only within the rules of the Transplantation of Human Organs and Tissues Act, which include who may donate to whom and approval by an authorisation committee. It must be voluntary and without payment."] },
  { q: "Brain-stem death",
    a: ["Brain-stem death is the permanent, irreversible loss of all brain-stem function. Indian law recognises it as death, and it must be certified by a board of doctors following a defined procedure.",
        "It is different from a coma. Only a medical board, following the procedure in the law, can certify it."] },
  { q: "Who can donate? Eligibility",
    a: ["Do not assume you are or are not eligible. Age, illness and medical history do not automatically rule people out. Doctors assess suitability at the time, under the law.",
        "This platform never decides eligibility."] },
  { q: "What a pledge does and does not do",
    a: ["Telling the platform or filling in a pledge shows your wish and helps your family understand it.",
        "A pledge does not guarantee donation and does not replace the consent and legal procedures that hospitals and authorised teams must follow. Family members or authorised persons are involved as the law requires, which is why telling them in advance helps."] },
  { q: "Common misconceptions",
    a: ["Doctors do not treat patients differently because they are donors. Saving the patient's life always comes first.",
        "Donation does not cost the donor's family anything for the donation itself.",
        "Organs and tissues cannot be bought or sold. Commercial dealing in human organs is a criminal offence under Indian law."] },
  { q: "The law and official sources",
    a: ["The main law is the Transplantation of Human Organs and Tissues Act, 1994 and the rules made under it. State rules and hospital procedures also apply.",
        "For current forms, eligibility, authorised hospitals and state processes, use NOTTO and your state's health department."] },
];

export const PREFS = [
  { id: "organ", label: "Organ donation after death" },
  { id: "tissue", label: "Tissue donation after death (for example corneas)" },
  { id: "living", label: "Information about living donation" },
  { id: "info", label: "I want more information before deciding" },
];

export const CONSENT_TEXT = [
  "My choice is voluntary. I have not been paid or promised anything, and I understand organs and tissues cannot be bought or sold.",
  "I understand this platform acknowledgement is not an official donor card and does not by itself register me or bind anyone.",
  "I understand doctors and authorised teams decide eligibility, and that the law and hospital procedures, including family or authorised-person involvement, apply.",
  "I can change or withdraw this expression of interest here at any time, and my changes are recorded in a history.",
];

export const ORGS_NOTE = "Only organisations that are authorised and verified by an administrator should be listed here. Real entries need an official registration or authorisation number, address and contact person, checked against the official register. This simulation lists none, so it does not invent any.";
