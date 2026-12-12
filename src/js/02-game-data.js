/* ============================================================================
   MODULE 2: MASTER GDD v2.1 CANONICAL DATA TABLES & ONBOARDING TIPS
   ============================================================================ */

const DIFFICULTIES = {
  easy: {
    id: "easy", name: "Easy", subtitle: "Quiet Trade Road", startGold: 150, payoutMult: 1.25, costMult: 0.80,
    ingCosts: [5, 10, 15, 20, 25], fairTolUp: 0.15, patienceMult: 1.20,
    msnMod: 10, msnCap: 99, casMult: 0.50, hirePerLv: 32, pourNarrow: 1.0,
    stipendGold: 15, nonActiveGold: 8, boardingPerStar: 2, realLifeRules: false,
    desc: "150g start, +25% payouts, -20% build costs, 25% market costs, +10% mission odds, 0.5x casualty risk (50/50 injury split)."
  },
  normal: {
    id: "normal", name: "Normal", subtitle: "Under the Red Banner", startGold: 75, payoutMult: 1.00, costMult: 1.00,
    ingCosts: [8, 16, 24, 32, 40], fairTolUp: 0.08, patienceMult: 1.00,
    msnMod: 0, msnCap: 99, casMult: 1.00, hirePerLv: 40, pourNarrow: 1.0,
    stipendGold: 15, nonActiveGold: 8, boardingPerStar: 2, realLifeRules: false,
    desc: "75g start, baseline v2.1 payouts & costs, 40% market costs, standard ±8% Fair pricing window."
  },
  hard: {
    id: "hard", name: "Hard", subtitle: "The Iron Tithe", startGold: 40, payoutMult: 0.85, costMult: 1.20,
    ingCosts: [11, 22, 33, 44, 55], fairTolUp: 0.00, patienceMult: 0.85,
    msnMod: -5, msnCap: 99, casMult: 1.20, hirePerLv: 48, pourNarrow: 1.0,
    stipendGold: 15, nonActiveGold: 8, boardingPerStar: 2, realLifeRules: false,
    desc: "40g start, -15% payouts, +20% build costs, 55% market costs, 1.2x fatal casualties. Clearing Hard unlocks Real Life."
  },
  reallife: {
    id: "reallife", name: "Real Life", subtitle: "Varek's Reign", startGold: 20, payoutMult: 0.75, costMult: 1.35,
    ingCosts: [16, 24, 36, 48, 64], fairTolUp: 0.00, patienceMult: 0.75,
    msnMod: -15, msnCap: 95, casMult: 1.50, hirePerLv: 54, pourNarrow: 0.70,
    stipendGold: 0, nonActiveGold: 6, boardingPerStar: 0, realLifeRules: true,
    desc: "Ironman Challenge: 20g start, -25% payouts, +35% costs, -30% pour zones, Alchemist Tap & Stipends disabled, 1.5x fatal casualties, 20% 1-shot Recon, no 85% auto-win."
  }
};

// FTL-Style Story Prologue & Campaign Milestone Dispatches
const STORY_DISPATCHES = {
  prologue: {
    kicker: "WEEK 1 · SUNDAY · THE OUTSKIRTS OF THE CAPITAL",
    title: "The Shadow Over the Kingdom",
    cta: "Open Your Tavern →",
    paragraphs: [
      "An angry, iron-fisted warlord—High Marshal Varek—has raised an army and seized the kingdom by force. Since the Red Banner rose above the capital spires, the realm has been run into the ground. Royal granaries are stripped bare to pay his garrisons, guilds have been outlawed, and ordinary citizens starve in fearful silence behind locked shutters.",
      "Out here along the misty forest trade road, your tavern—The Cobalt Chicken—has not yet felt the full weight of Varek's boot. The hearth still burns warm, woodsmen and couriers still trade honest coin for ale, and the deep pines keep the capital's chaos at arm's length.",
      "Yet every week, Red Banner patrols march closer down the road. You know it is only a matter of time before the tax collectors—or the torches—reach your door. For months you have wished there were something you could do to save your kingdom. For now, keep the lamps lit, pour every mug true, and listen carefully to whoever wanders in from the road."
    ],
    tiles: [
      { ico: "gold",      title: "Pour & Profit",      desc: "Hold SPACE or click patrons to nail Good & Perfect pours" },
      { ico: "fair",      title: "Master Fair Prices", desc: "Set prices on the Chalkboard & watch guest reactions" },
      { ico: "intel",     title: "Listen to Rumors",   desc: "Great pours earn tips and Whispered Intel from travelers" },
      { ico: "suspicion", title: "Keep Your Cover",    desc: "Always serve Regime patrols & keep Suspicion below 10" }
    ]
  },
  vespera_arrives: {
    kicker: "WEEK 1 · MONDAY · A STRANGER IN THE BACK BOOTH",
    title: "Vespera & The Adventurers Guild",
    cta: "Open Guild & Recruits →",
    ctaAction: "open-guild-recruits",
    paragraphs: [
      "Before you even unbar the shutters on Monday morning, a hooded botanist in a weathered lavender cloak slips quietly into your back-right booth with a woven herb basket and leather satchel. She introduces herself as Vespera—and tells you she has spent weeks scouting the trade roads for a discreet, welcoming tavern.",
      "With High Marshal Varek outlawing the city guilds, skilled scouts, fighters, and alchemists are scattered across the outskirts with nowhere to gather or take work. \"The Cobalt Chicken is the perfect location to establish an Adventurers Guild,\" Vespera says, laying a charter on the oak table. \"Let us post contracts from your back booth. We'll gather fresh herbs for your pantry, earn honest gold, and keep troublemakers off your porch.\"",
      "Vespera has already signed on as your first operative, and five wandering adventurers are waiting outside to be interviewed. Use your new Guild Hall to hire recruits, dispatch daily contracts, and assign idle operatives to campus stations."
    ],
    tiles: [
      { ico: "Charisma",  title: "1. Hire Recruits",    desc: "Open 🛡️ Guild → Recruits to hire up to 1 operative per day" },
      { ico: "Stealth",   title: "2. Send on Missions", desc: "Open 📜 Missions to dispatch Vespera & crew for herbs, gold & Intel" },
      { ico: "Survival",  title: "3. Work Stations",    desc: "Idle heroes work the Floor or Herb Garden nightly for gold & +12 XP" },
      { ico: "blacksmith",title: "4. Grow the Campus",  desc: "Upgrade the Taproom to expand Guild slots & unlock new classes" }
    ]
  },
  society_founded: {
    kicker: "TAPROOM LEVEL 3 · BEHIND LOCKED DOORS · THE TRUTH REVEALED",
    title: "The True Purpose: Petal and Thorn",
    cta: "Enter the Conspiracy →",
    paragraphs: [
      "With The Cobalt Chicken thriving and the upstairs rafters fortified, Vespera asks you to bolt the front door after hours and follow her up the stairs. Behind a false timber panel lies a candlelit war room centered around an heirloom oak table inlaid with a cobalt rose.",
      "\"You've earned the whole truth,\" Vespera says quietly, unfurling a marked map of the capital garrison. \"The Adventurers Guild was never just about bounties and foraging. It has been a front from the very first day—a cover to gather coin, test loyalties, and train an elite secret society capable of overthrowing High Marshal Varek's regime.\"",
      "Tonight, Petal and Thorn is officially founded. Any Guild operative who proves themselves by reaching Level 7 may now be sworn into the 5-seat Inner Circle (max 1 initiation per week). Prepare your Inner Circle carefully—they alone will have the nerve to infiltrate the capital and lead the uprising in Weeks 51 and 52."
    ],
    tiles: [
      { ico: "society",   title: "Swear In Lv.7+ Heroes", desc: "Initiate up to 5 elite operatives into Petal & Thorn (1/week)" },
      { ico: "intel",     title: "Gather Intel for Recon", desc: "Save Whispered Intel for Week 30 & Week 40 Capital Recon" },
      { ico: "briefing",  title: "Unlock Upstairs Sanctum", desc: "Switch to Room 3 [Sanctum] to inspect your Inner Circle" },
      { ico: "Strength",  title: "Weeks 51–52 Uprising",   desc: "Push Overthrow Probability to 85%+ to topple High Marshal Varek" }
    ]
  },
  week30_recon: {
    kicker: "WEEK 30 · CAPITAL INTELLIGENCE DISPATCH",
    title: "A Crack in the Marshal's Armor",
    cta: "Review Mission Board →",
    paragraphs: [
      "Smugglers riding in from the capital gate report that High Marshal Varek's garrison rotations have grown predictable. A one-shot Reconnaissance Milestone is now live on your Weekly Mission Board (6 Whispered Intel).",
      "Complete it to uncover the Key Finale Strength Trait—a decisive +15% advantage across every single Coup Operation in Weeks 51 and 52."
    ],
    tiles: null
  },
  week40_recon: {
    kicker: "WEEK 40 · URGENT COUNTER-INTELLIGENCE",
    title: "The Marshal's Countermeasures",
    cta: "Prepare the Inner Circle →",
    paragraphs: [
      "Ten weeks remain before the uprising. Varek's secret police have begun laying traps for dissidents throughout the palace district. A second one-shot Reconnaissance Milestone (6 Whispered Intel) has appeared on your Weekly Board.",
      "Infiltrate the Marshal's files to reveal the Regime's Finale Hazard Weakness—so you can ensure your 5 Inner Circle operatives never walk blindly into a fatal ambush."
    ],
    tiles: null
  },
  week51_finale: {
    kicker: "WEEK 51 · THE FINAL FORTNIGHT",
    title: "The Night of the Cobalt Rose",
    cta: "Command the Uprising →",
    paragraphs: [
      "You bar the heavy oak doors of The Cobalt Chicken and snuff the taproom lamps. Fifty weeks of poured ale, quiet coins, forged steel, and whispered secrets have led to this moment.",
      "High Marshal Varek's grip on the capital is stretched thin. Over the next 14 days, your Inner Circle will execute 28 covert Coup Operations—2 each day, with a mandatory 1-day rest cooldown between strikes. Push Overthrow Probability to 85% or higher to topple the tyrant decisively and free the kingdom."
    ],
    tiles: null
  }
};

const TAPROOM_TIERS = [
  null,
  { lv: 1, cost: 0,    guildCap: 3,  drinkSlots: 1, foodSlots: 0, dailies: 2, weeklies: 1, gardenSlots: 1, stableSlots: 0 },
  { lv: 2, cost: 600,  guildCap: 5,  drinkSlots: 2, foodSlots: 1, dailies: 3, weeklies: 2, gardenSlots: 1, stableSlots: 1 },
  { lv: 3, cost: 1500, guildCap: 10, drinkSlots: 2, foodSlots: 2, dailies: 5, weeklies: 3, gardenSlots: 2, stableSlots: 1 },
  { lv: 4, cost: 3200, guildCap: 15, drinkSlots: 2, foodSlots: 2, dailies: 6, weeklies: 4, gardenSlots: 2, stableSlots: 2 },
  { lv: 5, cost: 5500, guildCap: 20, drinkSlots: 2, foodSlots: 2, dailies: 8, weeklies: 5, gardenSlots: 3, stableSlots: 2 }
];

// iconIdx matches exact 4x8 grid in Items_UI.png (row * 8 + col)
const INGREDIENTS = [
  { id: "hops",    name: "Hops",             reqTapLv: 1, iconIdx: 12, emoji: "🌿" },
  { id: "herbs",   name: "Forest Herbs",     reqTapLv: 2, iconIdx: 13, emoji: "🌱" },
  { id: "berries", name: "Wild Berries",     reqTapLv: 3, iconIdx: 14, emoji: "🫐" },
  { id: "spice",   name: "Rare Spice",       reqTapLv: 4, iconIdx: 15, emoji: "🌶️" },
  { id: "honey",   name: "Nightshade Honey", reqTapLv: 5, iconIdx: 16, emoji: "🍯" }
];

const MENU_ITEMS = [
  { id: "cobalt_ale",    name: "Cobalt Ale",           cat: "drink", reqTapLv: 1, sweet: 6,  ing: ["hops"],            iconIdx: 0,  emoji: "🍺" },
  { id: "flatbread",     name: "Herb Flatbread",       cat: "food",  reqTapLv: 2, sweet: 9,  ing: ["herbs"],           iconIdx: 8,  emoji: "🥖" },
  { id: "woods_ale",     name: "Whispering Woods Ale", cat: "drink", reqTapLv: 2, sweet: 14, ing: ["hops","herbs"],    iconIdx: 1,  emoji: "🍵" },
  { id: "berry_tart",    name: "Glazed Berry Tart",    cat: "food",  reqTapLv: 3, sweet: 21, ing: ["hops","berries"],  iconIdx: 9,  emoji: "🥧" },
  { id: "cider",         name: "Brambleberry Cider",   cat: "drink", reqTapLv: 3, sweet: 25, ing: ["herbs","berries"], iconIdx: 2,  emoji: "🍷" },
  { id: "spiced_pastry", name: "Spiced Pastry",        cat: "food",  reqTapLv: 4, sweet: 28, ing: ["herbs","spice"],   iconIdx: 10, emoji: "🥟" },
  { id: "amber_reserve", name: "Spiced Amber Reserve", cat: "drink", reqTapLv: 4, sweet: 33, ing: ["berries","spice"], iconIdx: 3,  emoji: "🥃" },
  { id: "berry_pie",     name: "Berry Pie",            cat: "food",  reqTapLv: 5, sweet: 40, ing: ["berries","honey"], iconIdx: 11, emoji: "🍰" },
  { id: "moonwine",      name: "Moonwine",             cat: "drink", reqTapLv: 5, sweet: 47, ing: ["spice","honey"],   iconIdx: 4,  emoji: "🍾" }
];

// Extra icon indices from Items_UI.png for HUD, traits, reactions & UI badges
const UI_ICON_IDX = {
  swill: 5, gold: 6, intel: 7,
  Stealth: 17, Strength: 18, Survival: 19, Charisma: 20, Education: 21,
  blacksmith: 22, star: 23,
  cheap: 24, fair: 25, pricey: 26, outrageous: 27,
  suspicion: 28, injured: 29, society: 30, briefing: 31
};

const PATRON_TIERS = [
  null,
  { tier: 1, name: "Woodsman",       reqLv: 1, patience: 24, speed: 1.00, tipBonus: 0.00, intelBonus: 0.00, minItemLv: 1, maxItemLv: 3 },
  { tier: 2, name: "Courier",        reqLv: 2, patience: 14, speed: 1.35, tipBonus: 0.04, intelBonus: 0.02, minItemLv: 1, maxItemLv: 4, foodBias: true },
  { tier: 3, name: "Free Artisan",   reqLv: 3, patience: 20, speed: 1.00, tipBonus: 0.08, intelBonus: 0.08, minItemLv: 1, maxItemLv: 5 },
  { tier: 4, name: "Guild Envoy",    reqLv: 4, patience: 18, speed: 1.00, tipBonus: 0.14, intelBonus: 0.12, minItemLv: 1, maxItemLv: 5, snobLv1: true },
  { tier: 5, name: "Capital Noble",  reqLv: 5, patience: 12, speed: 1.00, tipBonus: 0.24, intelBonus: 0.18, minItemLv: 3, maxItemLv: 5 }
];

const TRAITS = ["Stealth", "Strength", "Survival", "Charisma", "Education"];
const TRAIT_ICONS = { Stealth: "🗡️", Strength: "💪", Survival: "🌲", Charisma: "🎭", Education: "📚" };

const CLASSES = [
  { id: "Assassin",   name: "Assassin",   traits: ["Stealth", "Education"],  reqTapLv: 1, reqAddon: null,         stations: ["garden","stage","floor"] },
  { id: "Archer",     name: "Archer",     traits: ["Stealth", "Survival"],   reqTapLv: 1, reqAddon: null,         stations: ["garden","stables","floor"] },
  { id: "Fighter",    name: "Fighter",    traits: ["Strength", "Charisma"],  reqTapLv: 1, reqAddon: null,         stations: ["floor"] },
  { id: "Alchemist",  name: "Alchemist",  traits: ["Survival", "Education"], reqTapLv: 1, reqAddon: null,         stations: ["garden","floor"] },
  { id: "Bard",       name: "Bard",       traits: ["Stealth", "Charisma"],   reqTapLv: 1, reqAddon: "stage",      stations: ["stage","floor"] },
  { id: "Knight",     name: "Knight",     traits: ["Strength", "Survival"],  reqTapLv: 2, reqAddon: "stables",    stations: ["floor","stables"] },
  { id: "Cavalier",   name: "Cavalier",   traits: ["Survival", "Charisma"],  reqTapLv: 2, reqAddon: "stables",    stations: ["stables","floor"] },
  { id: "Nightwatch", name: "Nightwatch", traits: ["Stealth", "Strength"],   reqTapLv: 3, reqAddon: null,         stations: ["floor","stage"] },
  { id: "Smith",      name: "Smith",      traits: ["Strength", "Education"], reqTapLv: 3, reqAddon: "blacksmith", stations: ["forge","floor"] },
  { id: "Professor",  name: "Professor",  traits: ["Charisma", "Education"], reqTapLv: 3, reqAddon: "blacksmith", stations: ["forge","garden","floor"] }
];

const XP_THRESHOLDS = [0, 0, 100, 250, 450, 700, 1025, 1450, 1925, 2475, 3100];

const BANDS = [
  { id: "caitlin",    name: "Caitlin and the Loud Sounds", fee: 35, tag: "Crowd Favorites", desc: "Maximizes Tip Frequency across all satisfied patrons." },
  { id: "velvet",     name: "Velvet and the Nightshade",   fee: 40, tag: "Loose Lips",      desc: "+20% Whispered Intel drops, -2 effective Suspicion Thu–Sat, clears -1 Suspicion Sat night." },
  { id: "crows",      name: "The Midnight Crows",          fee: 45, tag: "Encore Synergy",  desc: "Doubles Stage Idle Station daily Gold & doubles Stage patience drain reduction." },
  { id: "lateshift",  name: "The Late Shift",              fee: 15, tag: "Slow Burn",       desc: "Slows patron patience drain at all seats by -30%." },
  { id: "lowtide",    name: "Low Tide",                    fee: 20, tag: "Easygoing Crowd", desc: "Forgiving price tolerance (+10%), -2 effective Suspicion Thu–Sat, clears -1 Suspicion Sat night." },
  { id: "heavyhearts",name: "The Heavy Hearts",            fee: 25, tag: "Comfort Drinks",  desc: "Boosts orders and +35% tip bonus on Cobalt Ale & Whispering Woods Ale." },
  { id: "coldfront",  name: "Cold Front",                  fee: 25, tag: "Big Appetites",   desc: "Boosts food orders and +35% tip bonus across all unlocked foods." },
  { id: "highwater",  name: "Highwater",                   fee: 30, tag: "Fast Turnover",   desc: "+40% patron walking speed for higher daily customer volume." },
  { id: "glassharbor",name: "Glass Harbor",                fee: 35, tag: "Top Shelf",       desc: "+40% tip multiplier on Tier 4–5 items and draws wealthy Envoys/Nobles." },
  { id: "silverline", name: "Silverline",                  fee: 40, tag: "High Rollers",    desc: "Maximizes Tip Size (+45% gold spike) and attracts upper-tier patrons." }
];

const HORSE_TIERS = [
  { stars: 0.0, title: "Swaybacked Nag",          buy: 25,   sell: 20 },
  { stars: 0.5, title: "Scrawny Packhorse",       buy: 40,   sell: 32 },
  { stars: 1.0, title: "Common Draft Horse",      buy: 60,   sell: 48 },
  { stars: 1.5, title: "Hardy Road Palfrey",      buy: 90,   sell: 72 },
  { stars: 2.0, title: "Swift Courier Steed",     buy: 125,  sell: 100 },
  { stars: 2.5, title: "Trained Outrider Mount",  buy: 175,  sell: 140 },
  { stars: 3.0, title: "Purebred Courser",        buy: 250,  sell: 200 },
  { stars: 3.5, title: "Noble Destrier",          buy: 350,  sell: 280 },
  { stars: 4.0, title: "Armored Warhorse",        buy: 500,  sell: 400 },
  { stars: 4.5, title: "Royal Charger",           buy: 700,  sell: 560 },
  { stars: 5.0, title: "Grand Champion Warhorse", buy: 1000, sell: 800 }
];

const HERO_NAMES_M = ["Garrick","Thorne","Kaelen","Bram","Corvus","Alden","Vane","Rowan","Dorian","Malrik","Soren","Lucian","Baird","Caspian","Oswin","Roderick"];
const HERO_NAMES_F = ["Lyra","Sera","Mireille","Astrid","Freya","Isolde","Talia","Sylvi","Nadia","Brienne","Evelyn","Clara","Maeve","Verona","Linnea","Sabine"];
const HORSE_NAMES  = ["Cobalt Star","Bramble","Cinder","Nightwind","Ironhoof","Sunspire","Whisper","Oakheart","Silvermane","Stormcrest","Thornfoot","Amberjack","Duskrunner","Valiant"];
