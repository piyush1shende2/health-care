// Exercise library. General fitness information, not medical advice. Instructions are original text.
// Demonstration media: the clips in /public/videos are anatomy/motion visuals; add your own licensed demo videos per exercise via `clip`.
export const CATS = ["Cardio", "Strength", "Flexibility & mobility", "Mind & body", "Senior-friendly"];
export const LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const EQUIP = ["None", "Chair", "Resistance band", "Dumbbells", "Bicycle", "Pool", "Skipping rope", "Mat"];

const e = (id, name, cat, level, min, equip, desc, steps, safety, groups, alt, met, clip) =>
  ({ id, name, cat, level, min, equip, desc, steps, safety, groups, alt, met, clip });

export const EXERCISES = [
  e("walk", "Brisk walking", "Cardio", "Beginner", 30, "None", "Walking at a pace where you can talk but not sing.",
    ["Stand tall, look ahead, relax shoulders.", "Swing arms gently, heel-to-toe steps.", "Start with 10 minutes and add a few minutes each week."],
    "Wear supportive footwear. Slow down if you feel dizzy, chest pain or unusual breathlessness, and seek medical advice.", "Most people, including older adults", "Walk slowly on flat ground, or march on the spot indoors.", 3.5, "fitness"),
  e("run", "Running / jogging", "Cardio", "Intermediate", 25, "None", "Steady running or run-walk intervals.",
    ["Warm up with 5 minutes of walking.", "Alternate 1 minute jogging with 2 minutes walking.", "Cool down with walking and stretching."],
    "Build up gradually. Stop if you have joint pain, dizziness or chest discomfort.", "Healthy adults, teenagers with guidance", "Fast walking or cycling.", 8, "fitness"),
  e("cycle", "Cycling", "Cardio", "Beginner", 30, "Bicycle", "Outdoor or stationary cycling at an easy to moderate effort.",
    ["Adjust the seat so your knee is slightly bent at the bottom.", "Pedal smoothly at a comfortable pace.", "Keep your back relaxed and shoulders low."],
    "Use a helmet and lights outdoors. Avoid heavy traffic.", "Most adults", "Stationary bike with low resistance.", 6),
  e("swim", "Swimming", "Cardio", "Intermediate", 30, "Pool", "Low-impact whole-body exercise.",
    ["Warm up with easy lengths.", "Swim at a steady pace, resting at the wall.", "Finish with slow floating or walking in water."],
    "Swim only in supervised pools. Never swim alone if you are a beginner.", "Adults, people with joint pain (with advice)", "Walking in shallow water.", 6),
  e("skip", "Skipping", "Cardio", "Intermediate", 10, "Skipping rope", "Jumping rope in short rounds.",
    ["Hold the handles at hip height.", "Turn from the wrists and hop lightly on the balls of your feet.", "Do 30 seconds on and 30 seconds rest."],
    "High-impact. Avoid if you have knee, ankle or back problems unless cleared.", "Healthy adults", "Step side to side without the rope.", 10),
  e("stairs", "Stair climbing", "Cardio", "Beginner", 10, "None", "Using stairs for a short cardio session.",
    ["Hold the handrail if needed.", "Step up with the whole foot on the stair.", "Walk down slowly and carefully."],
    "Use the handrail. Stop if you feel dizzy or short of breath.", "Healthy adults", "Single step-ups on a low step.", 6),

  e("squat", "Bodyweight squat", "Strength", "Beginner", 10, "None", "Sit-down-and-stand-up movement that strengthens legs and hips.",
    ["Feet shoulder-width apart, toes slightly out.", "Push hips back and bend knees as if sitting on a chair.", "Keep chest lifted, then press through heels to stand."],
    "Keep knees tracking over toes. Reduce depth if you feel knee pain.", "Most adults", "Sit-to-stand from a chair.", 5, "strength"),
  e("pushup", "Push-up", "Strength", "Intermediate", 10, "None", "Upper-body strength for chest, shoulders and arms.",
    ["Hands under shoulders, body in a straight line.", "Lower your chest toward the floor, elbows about 45° from your body.", "Press back up without sagging the hips."],
    "Stop if you feel shoulder or wrist pain.", "Healthy adults", "Push-ups with hands on a wall or table.", 4),
  e("lunge", "Lunge", "Strength", "Intermediate", 10, "None", "Single-leg strength and balance.",
    ["Step forward with one leg.", "Lower the back knee toward the floor.", "Push through the front heel to return."],
    "Keep your front knee above the ankle. Hold a wall for balance if needed.", "Healthy adults", "Supported split squat holding a chair.", 4, "strength"),
  e("band", "Resistance-band row", "Strength", "Beginner", 10, "Resistance band", "Strengthens the upper back and improves posture.",
    ["Anchor the band at chest height or sit with it around your feet.", "Pull elbows back, squeezing shoulder blades.", "Return slowly."],
    "Check the band for tears. Do not let it snap back.", "Adults and older adults", "Use a lighter band.", 3.5, "posture"),
  e("dumbbell", "Dumbbell shoulder press", "Strength", "Intermediate", 10, "Dumbbells", "Overhead press for shoulders and arms.",
    ["Hold weights at shoulder height.", "Press up without arching your back.", "Lower slowly."],
    "Start light. Stop with neck or shoulder pain.", "Healthy adults", "Use water bottles as light weights.", 4, "strength"),

  e("stretch", "Full-body stretching", "Flexibility & mobility", "Beginner", 10, "Mat", "Gentle stretches for major muscle groups.",
    ["Hold each stretch for 20-30 seconds.", "Breathe slowly and do not bounce.", "Stretch both sides."],
    "Stretch only to mild tension, never pain.", "Everyone", "Seated stretches.", 2.3, "stretch"),
  e("hip", "Hip mobility circles", "Flexibility & mobility", "Beginner", 8, "None", "Loosens hips and lower back.",
    ["Stand holding a wall.", "Lift one knee and draw slow circles.", "Switch direction, then switch legs."],
    "Move within a comfortable range.", "Adults, desk workers", "Seated knee circles.", 2.5, "mobility"),
  e("posture", "Desk posture reset", "Flexibility & mobility", "Beginner", 5, "Chair", "A quick break for people who sit for long hours.",
    ["Sit tall, feet flat.", "Roll shoulders back 10 times.", "Gently tuck your chin and hold 10 seconds, then stand and walk for 1 minute."],
    "Stop if you feel numbness or sharp pain.", "Working professionals", "Do it standing.", 2, "posture"),
  e("balance", "Single-leg balance", "Flexibility & mobility", "Beginner", 5, "None", "Improves stability.",
    ["Stand next to a wall or sturdy chair.", "Lift one foot a little and hold for 10-20 seconds.", "Switch sides."],
    "Always keep a support within reach.", "Older adults and everyone", "Hold the wall with both hands.", 2.5),

  e("yoga", "Beginner yoga flow", "Mind & body", "Beginner", 20, "Mat", "Slow sequence of stretches linked with breathing.",
    ["Start in a comfortable seat and breathe slowly.", "Move through cat-cow, child's pose and gentle forward fold.", "Finish with 2 minutes of quiet rest."],
    "Skip any pose that hurts. Pregnant users should follow guidance from their doctor or a qualified prenatal instructor.", "Most people", "Chair yoga.", 2.5, "stretch"),
  e("breath", "Slow breathing", "Mind & body", "Beginner", 5, "None", "Calms the body and attention.",
    ["Sit comfortably.", "Breathe in through the nose for 4 counts.", "Breathe out slowly for 6 counts. Repeat for 5 minutes."],
    "If you feel light-headed, return to normal breathing.", "Everyone", "Breathe normally and count only the out-breath.", 1.5, "wellbeing"),
  e("meditate", "Quiet sitting meditation", "Mind & body", "Beginner", 10, "None", "Rest attention on the breath.",
    ["Sit upright and close your eyes or soften your gaze.", "Notice the breath at the nose or belly.", "When your mind wanders, gently return."],
    "General wellbeing practice. It does not replace professional mental healthcare.", "Everyone", "Guided body scan lying down.", 1.3, "wellbeing"),

  e("chair", "Chair exercises", "Senior-friendly", "Beginner", 15, "Chair", "Seated arm and leg movements.",
    ["Sit tall on a sturdy chair without wheels.", "Lift one knee at a time, then extend legs.", "Do gentle arm raises."],
    "Use a stable chair against a wall.", "Older adults, people with limited mobility", "Do fewer repetitions.", 2.5),
  e("sit2stand", "Sit-to-stand", "Senior-friendly", "Beginner", 5, "Chair", "Builds leg strength for daily life.",
    ["Sit at the front of a firm chair.", "Lean forward slightly and stand up.", "Sit down slowly with control."],
    "Keep the chair against a wall. Use your hands for support if needed.", "Older adults", "Use armrests.", 3, "strength"),
  e("lowwalk", "Low-impact walking", "Senior-friendly", "Beginner", 20, "None", "Easy walking on flat, even ground.",
    ["Choose a safe, even path.", "Walk at an easy pace.", "Rest when you need to."],
    "Walk with company if possible, and carry water.", "Older adults, rehabilitation (with clearance)", "Walk indoors.", 2.8),
];

export const TEMPLATES = [
  { name: "Beginner week", level: "Beginner", items: [["Mon", "walk"], ["Tue", "stretch"], ["Wed", "squat"], ["Thu", "yoga"], ["Fri", "walk"], ["Sat", "posture"], ["Sun", "breath"]] },
  { name: "Intermediate week", level: "Intermediate", items: [["Mon", "run"], ["Tue", "pushup"], ["Wed", "cycle"], ["Thu", "lunge"], ["Fri", "swim"], ["Sat", "yoga"], ["Sun", "hip"]] },
  { name: "Advanced week", level: "Advanced", items: [["Mon", "run"], ["Mon", "pushup"], ["Tue", "dumbbell"], ["Wed", "skip"], ["Thu", "lunge"], ["Fri", "run"], ["Sat", "yoga"], ["Sun", "stretch"]] },
  { name: "Gentle senior week", level: "Beginner", items: [["Mon", "lowwalk"], ["Tue", "chair"], ["Wed", "balance"], ["Thu", "lowwalk"], ["Fri", "sit2stand"], ["Sat", "breath"], ["Sun", "stretch"]] },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const GOALS = ["General fitness", "Weight management", "Strength", "Flexibility", "Cardiovascular fitness", "Endurance", "Mobility", "Stress reduction", "Better sleep", "General wellbeing"];

export const SAMPLE_CHALLENGES = [
  { id: "CH-WALK", name: "Daily walking challenge", unit: "minutes", target: 30, days: 7, desc: "Walk for 30 minutes a day for a week." },
  { id: "CH-YOGA", name: "Weekly yoga programme", unit: "sessions", target: 3, days: 7, desc: "Three gentle yoga sessions this week." },
  { id: "CH-VILL", name: "Village fitness campaign", unit: "minutes", target: 150, days: 7, desc: "A community challenge run by a health worker. Total weekly active minutes." },
];

// SAMPLE professionals only. They are not real people and nothing is verified.
export const PROFESSIONALS = [
  { id: "PR-1", name: "Sample Trainer A", role: "Certified fitness trainer", mode: "Online and offline", lang: "English, Hindi" },
  { id: "PR-2", name: "Sample Yoga Instructor B", role: "Yoga instructor", mode: "Online", lang: "English, Marathi" },
  { id: "PR-3", name: "Sample Physiotherapist C", role: "Physiotherapist", mode: "Offline", lang: "English, Hindi" },
  { id: "PR-4", name: "Sample Nutrition Professional D", role: "Nutrition professional", mode: "Online", lang: "English, Hindi" },
];

export const DEVICES = [
  { id: "hc", name: "Google Health Connect", how: "Android only. Needs a native Android companion app that requests Health Connect permissions. A website cannot read it directly." },
  { id: "hk", name: "Apple HealthKit", how: "iOS only. Needs a native iPhone app with HealthKit entitlement and explicit permission per data type." },
  { id: "watch", name: "Smartwatches and fitness bands", how: "Each brand has its own cloud API and developer approval. Connect only through the official API with the user's consent." },
  { id: "ble", name: "Bluetooth health devices", how: "BP monitors, glucometers and scales can be read with Web Bluetooth in some browsers, using the device's published profile." },
];
