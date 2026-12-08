// One clip per module (+ hero and a bonus clip). Files live in /public/videos (see scripts/optimize-videos.sh).
const v = (slug, title, caption) => ({ slug, title, caption, src: `/videos/${slug}.mp4`, poster: `/videos/${slug}.jpg` });

export const VIDEOS = {
  hero: v("hero", "Body scan", "A full-body scan, the way a clinician sees it."),
  emergency: v("emergency", "CPR in action", "Chest compressions: what happens inside the body."),
  find: v("find", "Inside the human body", "Muscles, vessels and organs, layer by layer."),
  rural: v("rural", "Hydration", "Why clean water matters: follow a sip through the body."),
  documents: v("documents", "Brain and nerves", "The nervous system that every record is about."),
  marketplace: v("marketplace", "Medicine journey", "How a tablet travels through your digestive system."),
  blood: v("blood", "Blood vessels", "Blood moving through the heart and vessels."),
  community: v("community", "Germs and immunity", "The invisible world that health camps protect us from."),
  careers: v("careers", "Anatomy of the eye", "An exploded view of the eye, layer by layer."),
  business: v("business", "Heart + technology", "Where health and technology meet."),
  network: v("network", "Nervous network", "Signals travelling along the spine: everything is connected."),
  records: v("records", "Kidney filtration", "A close look at how kidneys filter blood."),
  ambulance: v("ambulance", "Breathing", "Lungs in motion."),
  bonus: v("bonus", "Eating and digestion", "From the first bite to the bloodstream."),
  // Fitness & wellbeing
  fitness: v("fitness", "Move your body", "Running: every stride works the whole body."),
  posture: v("posture", "Sitting and your spine", "What long hours at a desk do to your back."),
  wellbeing: v("wellbeing", "Calm mind, calm body", "How breathing and a quiet mind reach the whole body."),
  strength: v("strength", "Strength training", "The muscles that work in a deadlift."),
  organs: v("organs", "Organs and exercise", "Your organs' favourite exercises."),
  mobility: v("mobility", "Hip mobility", "The hip joint and the muscles around it."),
  stretch: v("stretch", "Stretching", "Gentle stretching for flexibility."),
};
// Reuse existing clips where a new page has no clip of its own.
VIDEOS.donation = { ...VIDEOS.records, slug: "donation", title: "Organs at work", caption: "How the kidneys filter blood." };
VIDEOS.helplines = { ...VIDEOS.emergency, slug: "helplines", title: "Emergency numbers", caption: "Call 112 in any emergency." };
// Funeral & Memorial is deliberately still: a calm poster only, no motion.
VIDEOS.funeral = { slug: "funeral", title: "Funeral & Memorial Services", caption: "Calm, simple support for families.", src: null, poster: "/videos/funeral.jpg" };

// route path -> clip used in the page header
export const PAGE_VIDEO = {
  "/find": "find", "/emergency": "emergency", "/ambulance": "ambulance", "/rural": "rural",
  "/documents": "documents", "/marketplace": "marketplace", "/records": "records", "/blood": "blood",
  "/community": "community", "/helplines": "helplines", "/fitness": "fitness", "/donation": "donation", "/funeral": "funeral", "/careers": "careers", "/business": "business", "/network": "network",
};

// Order for the "Health stories" reel on the home page.
export const FITNESS_REEL = ["fitness", "strength", "stretch", "mobility", "posture", "wellbeing", "organs"];
export const REEL = ["hero", "find", "blood", "records", "ambulance", "emergency", "documents", "network",
  "business", "careers", "community", "rural", "marketplace", "bonus"];
