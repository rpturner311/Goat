// Deterministic, ridiculous goat dating profiles.
// The same photo always gets the same profile (seeded by the iNaturalist photo id).
(function () {
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const pickN = (r, a, n) => {
    const c = a.slice(), out = [];
    while (out.length < n && c.length) out.push(c.splice(Math.floor(r() * c.length), 1)[0]);
    return out;
  };
  const between = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

  const FIRST = [
    "Billy", "Nanny", "Gruff", "Vincent van Goat", "Kid Rock", "Baaarbara", "Cheddar", "Feta",
    "Chèvre", "Pickles", "Oatmeal", "Butters", "Clover", "Barnaby", "Hayley", "Goatimus Prime",
    "Brie", "Gouda", "Waffles", "Nugget", "Tater Tot", "Doug", "Kevin", "Gary", "Linda", "Susan",
    "Brenda", "Todd", "Chad", "Brad", "Karen (not like that)", "Pumpernickel", "Biscuit", "Muffin",
    "Sir Bleats-a-Lot", "Lady Baa Baa", "Taylor Shift", "Elvis Goatsley", "Goatzilla", "Hoofus",
    "Bleatrice", "Baaxter", "Ramona", "Hornelius", "Capricia", "Chompers", "Tin Can Tim", "Udderly Ursula",
    "Shakira (hooves don't lie)", "Gertrude", "Mildred", "Ethel", "Herbert", "Melvin", "Cornelius",
    "Dolly", "Rosie", "Juniper", "Thistle", "Bramble", "Alfalfa", "Hazel", "Pepper", "Sprout",
    "Beyoncé (no relation)", "Goatfrey", "Nibbles", "Sir Munch", "Princess Buttercup", "Ziggy",
    "Kidney Bean", "Baa-bara Streisand", "Ruth Baader Ginsburg", "Leonardo DiCapra", "Goat Malone",
    "Shania Twain-Horns", "Bleat Bleatman", "Lil' Bleat", "MC Hammerhorn", "Socks", "Ramsey",
  ];
  const LAST = [
    "von Hoofington", "McBleat", "the Gruff", "Hornsby", "Baa-ker", "Chewsalot", "Fencejumper",
    "of the Upper Pasture", "III, Esq.", "Cliffhanger", "Hayworth", "Grazewell", "", "", "", "",
    "the Unfenced", "Rockclimber", "Snackwell", "Kidman", "Nibblesworth", "Goatberg", "Ruminant",
  ];
  const JOBS = [
    "Professional lawn consultant", "Goat yoga instructor", "Cardboard sommelier",
    "Fence escape artist", "Freelance screamer", "Influencer (12 followers, all chickens)",
    "Director of Climbing Things I Shouldn't", "Self-employed weed removal specialist",
    "Chief Snack Officer", "Hedge fund manager (I eat hedges)", "Retired petting zoo veteran",
    "Car roof inspector", "Barn DJ", "Amateur philosopher (mostly just staring)",
    "Unpaid intern at the hay barn", "Crypto investor (CapraCoin)", "Brush clearance contractor",
    "Stand-up comedian (headbutt-down comedian)", "Mountain real estate (cliff-side only)",
    "Cheese industry insider", "Professional side-eye giver", "Wine country lawnmower",
    "Tiny-house owner (it's a doghouse)", "Laundry thief", "Paper shredder (unlicensed)",
  ];
  const EDU = [
    "Baa-rvard", "University of Wisconsin–Grazing", "School of Hard Knocks (and headbutts)",
    "Yale (I ate the brochure)", "MIT – Munching Institute of Technology", "Pasture Community College",
    "Self-taught via YouTube", "Hoof-ington Post Grad", "Oxford (the shoes, I ate them)",
    "Cliff University, rock climbing major", "4-H, Blue Ribbon Class of '22", "Goat-ingen Academy",
  ];
  const BIOS = [
    "Looking for someone who won't judge me for eating the dating profile I wrote for you. This is take two.",
    "5'2\" at the shoulder, 6'1\" when standing on your car.",
    "I'm not saying I'm the GOAT, but I am literally a goat.",
    "Love long walks to the edge of the fence and staring at what's on the other side.",
    "Swipe right if you have a tin can, a trampoline, or low self-esteem about your garden.",
    "My therapist says I need to stop headbutting people I like. My therapist has a bruise.",
    "I yell when I'm happy. I yell when I'm sad. I yell at 4:45 AM for no reason. Let's do this.",
    "Recently single. My ex said I was \"too into climbing things.\" Anyway here's me on a roof.",
    "Have you ever eaten a whole bush in one sitting? No? Then you haven't lived.",
    "Fluent in Bleat, conversational in Screaming, learning Silence (it's hard).",
    "Just a simple goat with simple needs: hay, sunshine, and the complete destruction of your begonias.",
    "Will steal your hat. Will not give it back. Will not apologize. Will look cute doing it.",
    "Pupils are horizontal. Standards are not.",
    "I have no concept of personal space and I think that's beautiful.",
    "My love language is chewing on your sleeve.",
    "Not here for drama. Here for snacks. Drama is fine if snacks are involved.",
    "Sapiosexual. Also cardboard-sexual. Mostly cardboard-sexual.",
    "Two things I can't live without: hay and a sense of impending chaos.",
    "If you can't handle me at my headbutt, you don't deserve me at my nuzzle.",
    "I contain multiple stomachs and zero regrets.",
    "Don't text me 'hey'. Text me 'hay'. Spelling matters.",
    "Currently mid-escape. Swipe fast.",
  ];
  const WILD_BIOS = [
    "I live on a 70° cliff and I'm not coming down. Long distance only.",
    "Gravity is a suggestion. Commitment is not.",
    "Looking for someone who can keep up. Spoiler: you can't. Bring a helicopter.",
    "My horns are bigger than your apartment. Not a flex, just a fact.",
    "Salt licker. Rock enjoyer. Avalanche survivor (x3).",
    "Haven't seen a fence in my life and I intend to keep it that way.",
    "Parkour, but on a mountain, and if I fall I die. Romantic, right?",
    "Wild at heart. Also wild everywhere else. Legally protected.",
  ];
  const PROMPTS = [
    ["My most irrational fear", ["Puddles.", "Umbrellas opening. Why do they DO that.", "Running out of things to climb.", "The mailbox. It knows what it did.", "A plastic bag moving in the wind. Pure evil."]],
    ["The way to win me over is", ["Show up with a pumpkin. No pumpkin, no chance.", "Let me stand on your back.", "Don't make eye contact, then do.", "Bring cardboard. Corrugated. You know the kind.", "Scratch the spot behind my horns and I'm yours forever (5 minutes)."]],
    ["I'm looking for", ["Someone to headbutt. Gently. Mostly.", "A fence buddy — you hold it, I'll jump it.", "A partner in crime (the crime is eating the neighbor's roses).", "Long-term grazing partner.", "Whoever owns that Subaru. I've been on its roof. I feel connected."]],
    ["My simple pleasures", ["Screaming into the void and the void screaming back (it's Doug).", "Sunbathing on a woodpile.", "Christmas trees in January.", "Eating a sign that says 'Don't Feed The Goats'.", "Sneezing on people."]],
    ["Two truths and a lie", ["I've been to space. I ate a tire. I can open gate latches.", "I'm 40% pure muscle. I've never screamed. I've headbutted a mailman.", "I can climb trees. I'm vegan. I've never eaten a phone."]],
    ["Unusual skills", ["I can open any gate in under 4 seconds.", "Synchronized fainting (if I'm into you I'll literally fall over).", "Balancing on a single fence post for 3 hours.", "Eating a paper map so nobody ever finds me.", "Perfect impression of a human screaming."]],
    ["Typical Sunday", ["Wake up at 4. Scream. Nap. Scream. Eat a sock. Brunch.", "Climb the barn, refuse to get down, become a local news story.", "Goat yoga. I'm the instructor. Nobody signed up. I stand on myself."]],
    ["Dating me is like", ["A petting zoo but I'm the only animal and I bite.", "Getting a new roommate who eats your mail.", "Hiking, but uphill, forever, with yelling."]],
    ["Green flags I look for", ["Has an open-concept garden.", "Knows the difference between hay and straw.", "Owns a trampoline. Non-negotiable."]],
    ["We'll get along if", ["You don't mind me eating your shoelaces mid-conversation.", "You laugh at my jokes (they're all just 'BAAAH').", "You think rules are more like guidelines."]],
  ];
  const INTERESTS = [
    "🌿 Grazing", "🧗 Climbing", "📦 Cardboard", "🎺 Screaming", "🧘 Goat Yoga", "🌹 Eating Roses",
    "🚗 Car Roofs", "🥫 Tin Cans", "🎄 Christmas Trees", "🧀 Cheese (complicated)", "🏃 Escaping",
    "😤 Headbutting", "🥨 Pretzels", "👟 Shoelaces", "🍂 Leaves", "🌞 Sunbathing", "📰 Newspapers",
    "🪵 Woodpiles", "🎃 Pumpkins", "🧂 Salt Licks", "🛷 Trampolines", "🍎 Apples", "📸 Photobombing",
    "🎸 Barn Rock", "♟️ Staring Contests", "🏔️ Cliffs", "🧦 Socks", "🌀 Chaos",
  ];
  const DISTANCE = [
    () => "On your roof", (r) => `${between(r, 1, 9)} fences away`, (r) => `${between(r, 1, 40)} km away`,
    () => "In your garden right now", () => "Next pasture over", (r) => `${between(r, 2, 900)} m up a cliff`,
    () => "Behind you", () => "Stuck in a fence nearby",
  ];
  const WILD_DISTANCE = [
    (r) => `${between(r, 1200, 4500)} m above sea level`, () => "Somewhere vertical",
    (r) => `${between(r, 3, 80)} km of switchbacks away`, () => "On a ledge you can't reach",
  ];
  const LOOKING = ["Long-term grazing", "Something casual (I'll eat it)", "A fence buddy",
    "Just here for the snacks", "Still figuring it out (chewing on it)", "Herd mentality", "A sugar daddy (sugar beets)"];
  const RED_FLAGS = ["Ate my last partner's homework (and passport)", "Screams during movies",
    "Will 100% stand on your laptop", "Has never once used the gate properly", "Smells like goat (sorry)",
    "Fainted on our last date, twice", "Owes the chickens money", "Has a restraining order from a lawn gnome"];
  const GREEN_FLAGS = ["Excellent at recycling (eats it)", "Great with kids (has 7)", "Loyal to a fault",
    "Will defend you from mailmen", "Low-maintenance: just needs a rock", "Already house-trained (lie)",
    "Mows your lawn for free", "Emotionally available (always yelling feelings)"];
  const OPENERS = ["Baaaah? 👀", "u up? 🐐", "I ate your profile pic. Send another.", "Hay there.",
    "Is your name Hay? Because I want to eat you. Wait that came out wrong.",
    "Do you have a map? Because I just ate mine.", "BAAAAAAAAAAAAAAH", "Are you a fence? Because I'm jumping on you.",
    "I'd climb a mountain for you. I'd climb anything, honestly.", "nice shoes. are they edible.",
    "You must be a tin can, because I can't stop thinking about chewing on you.",
    "*headbutts you affectionately*", "My horns aren't the only thing that's curly. My hair is too."];
  const REPLIES = ["BAAAAH", "*eats phone*", "lol", "*stares at you with horizontal pupils*",
    "ok but have u tried cardboard", "sorry, was on a roof", "MEHHHHHH", "brb, escaping",
    "that's so baa-d 😂", "*sends a picture of a bush*", "I literally just fainted", "hay 👋",
    "my mom says I can't date outside the herd", "i'm not crying, it's just hay fever",
    "can u bring snacks", "omg same", "*headbutts screen*", "wait are u a farmer?? 😳",
    "goat to go, my pasture is calling", "you had me at 'hay'", "*chews on your message*",
    "k but what's your stance on fences", "i love u. also i ate your shoe. both can be true."];

  const WILD = /ibex|markhor|tur\b|bezoar|mountain goat|kri-kri|wild goat/i;

  function seedFrom(goat) {
    const m = /photos\/(\d+)/.exec(goat.i);
    return m ? +m[1] : goat.o;
  }

  function makeProfile(goat) {
    const r = mulberry32(seedFrom(goat));
    const wild = WILD.test(goat.sp);
    const last = pick(r, LAST);
    const name = pick(r, FIRST) + (last ? " " + last : "");
    const age = between(r, 1, wild ? 16 : 13);
    const prompts = pickN(r, PROMPTS, 2).map(([q, as]) => ({ q, a: pick(r, as) }));
    return {
      name,
      age,
      humanAge: age * 6 + between(r, 0, 5),
      wild,
      species: goat.sp,
      job: wild ? pick(r, ["Professional cliff dweller", "Avalanche consultant", "Mountain influencer", "Rock collector (I lick them)", ...JOBS.slice(0, 4)]) : pick(r, JOBS),
      edu: pick(r, EDU),
      distance: pick(r, wild ? WILD_DISTANCE : DISTANCE)(r),
      bio: wild && r() < 0.7 ? pick(r, WILD_BIOS) : pick(r, BIOS),
      prompts,
      interests: pickN(r, INTERESTS, between(r, 3, 5)),
      looking: pick(r, LOOKING),
      red: pick(r, RED_FLAGS),
      green: pick(r, GREEN_FLAGS),
      height: wild ? "Varies with altitude" : `${between(r, 20, 34)}" at the shoulder`,
      zodiac: r() < 0.85 ? "Capricorn (obviously)" : "Aries (identity crisis)",
      verified: r() < 0.3,
      pickiness: 0.25 + r() * 0.5, // chance this goat likes you back
      opener: pick(r, OPENERS),
    };
  }

  window.GoatProfiles = {
    make: makeProfile,
    reply: () => REPLIES[Math.floor(Math.random() * REPLIES.length)],
  };
})();
