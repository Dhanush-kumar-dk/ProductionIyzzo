import { supabase, supabaseUrl, supabaseKey } from "../supabase";
import { inferProductCategory } from "../utils/category";
import { extractAsin } from "../utils/affiliate";
import {
  buildProductSlug,
  extractProductIdCandidates,
  getProductCanonicalUrl,
  getProductPath,
  slugifyProductName,
} from "../utils/productUrl";

export { buildProductSlug, getProductPath, getProductCanonicalUrl, slugifyProductName };

export const DEFAULT_PRICE_AS_OF = "03 Dec 2026, 12:30 PM IST";
export const DEFAULT_LAST_UPDATED = "03 Dec 2026";

export type BuyerFeedbackSummary = {
  overview: string;
  praisedFor: string[];
  commonComplaints: string[];
};

export type Product = {
  id: string;
  /** Supabase products.id, kept when a DB row is merged into a curated entry (price_history is keyed by it) */
  dbId?: string;
  name: string;
  category?: string;
  price?: string;
  mrp?: string;
  rating?: number;
  ratingCount?: number;
  image: string;
  image1?: string;
  image2?: string;
  additionalImages?: string[];
  url: string;
  editorBadge?: string;
  shortDetail?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
  whoItsFor?: string;
  specs?: { [key: string]: string };
  buyerFeedbackSummary?: BuyerFeedbackSummary;
  yearnitScore?: number;
  verdictLine?: string;
  bestFor?: string;
  skipIf?: string;
  reviewedBy?: string;
  lastUpdated?: string;
  priceTimestamp?: string;
  isLivePrice?: boolean;
};

export const CURATED_PRODUCTS: Product[] = [
  {
    id: "B09N3ZNHTY",
    name: "boAt Airdopes 141 True Wireless Earbuds with 42H Playtime",
    category: "Audio & Wearables",
    price: "1,099",
    mrp: "4,490",
    rating: 4.0,
    ratingCount: 198420,
    image: "https://m.media-amazon.com/images/I/51HBom8xz7L._SL1100_.jpg",
    image1: "https://m.media-amazon.com/images/I/61KNJav3S9L._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B09N3ZNHTY",
    editorBadge: "Top Value Pick",
    shortDetail: "8mm Dynamic Drivers • 42H Total Playback • ASAP Charge (5 min = 75 min) • ENx Quad Mics",
    summary:
      "A rugged, pocket-friendly pair of true wireless earbuds designed for marathon listening sessions. Features 8mm dynamic drivers tuned for energetic bass, ENx environmental noise cancellation for voice calls, and IPX4 water resistance.",
    pros: [
      "Massive 42-hour combined battery backup with pocket charging case",
      "ASAP Charge technology gives 75 minutes of listening from a 5-minute charge",
      "Instant Wake N' Pair (IWP) connects automatically when the lid opens",
    ],
    cons: [
      "Plastic build feel reflects its budget-oriented tier",
      "Bass-forward tuning may slightly overshadow delicate vocal mid-frequencies",
    ],
    whoItsFor:
      "Everyday commuters, college students, and gym-goers seeking reliable audio endurance without spending heavily.",
    specs: {
      "Battery Playtime": "Up to 42 Hours total (6 hours per earbud)",
      "Charging Port": "Type-C ASAP Charge",
      "Driver Size": "8mm Dynamic Drivers",
      "Water Resistance": "IPX4 Sweat and Splash Proof",
      "Microphone": "Quad Mics with ENx Environmental Noise Cancellation",
      "Bluetooth Version": "v5.1 with Instant Wake N' Pair (IWP)",
    },
    reviewedBy: "aravind-nair",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.3,
    verdictLine: "Best battery life and quick top-up around ₹1,000",
    bestFor: "Daily commuters and gym users who charge earbuds once a week",
    skipIf: "You need Active Noise Cancellation or clear mics on noisy roads",
    buyerFeedbackSummary: {
      overview:
        "Long-term buyers consistently highlight week-long case battery endurance and punchy low-end tuning for commutes and workouts. Most complaints center on average outdoor call mic isolation in heavy wind or traffic and the lightweight plastic case finish.",
      praisedFor: [
        "Reliable 4–6 days of commute use per case charge",
        "Quick 5-minute Type-C top-ups before heading out",
        "Secure in-ear fit during jogging and gym sessions",
      ],
      commonComplaints: [
        "Background traffic noise still bleeds into calls outdoors",
        "Glossy charging case picks up light pocket scuffs over time",
      ],
    },
  },
  {
    id: "B0CHX1W1XY",
    name: "Apple iPhone 15 (128 GB) - Dynamic Island & 48MP Camera",
    category: "Mobiles & Tech",
    price: "65,999",
    mrp: "79,900",
    rating: 4.6,
    ratingCount: 14280,
    image: "https://m.media-amazon.com/images/I/71657TiFeHL._SL1500_.jpg",
    image1: "https://m.media-amazon.com/images/I/61bK6PMOC3L._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B0CHX1W1XY",
    editorBadge: "Flagship Choice",
    shortDetail: "Dynamic Island • 48MP Main Camera with 2x Telephoto • A16 Bionic • Universal USB-C",
    summary:
      "Apple's generation baseline balances flagship ergonomics with high-end photographic capabilities. It incorporates the Dynamic Island interactive notification pill, color-infused back glass with contoured edges, and universal USB-C charging.",
    pros: [
      "48MP main sensor enables sharp 2x optical-quality zoom portraits",
      "USB-C connector enables unified charging with iPads and laptops",
      "A16 Bionic chip delivers effortless computational photography and gaming",
    ],
    cons: [
      "Display refresh rate is capped at standard 60Hz rather than 120Hz ProMotion",
      "Charging speed is capped at 20W wired",
    ],
    whoItsFor:
      "Content creators, mobile photographers, and upgraders wanting top-tier build quality and guaranteed long-term iOS updates.",
    specs: {
      "Display": "6.1-inch Super Retina XDR OLED Display (2000 nits peak)",
      "Processor": "A16 Bionic chip with 5-core GPU",
      "Camera Setup": "Advanced dual-camera (48MP Main + 12MP Ultra Wide)",
      "Connector": "USB-C with USB 2 speeds",
      "Security": "Face ID enabled by TrueDepth camera",
      "Water Resistance": "Rated IP68 (maximum depth of 6 meters up to 30 minutes)",
    },
    reviewedBy: "aravind-nair",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.9,
    verdictLine: "Best-value compact flagship with USB-C and 48MP photos",
    bestFor: "iOS upgraders from iPhone 11/12/13 wanting reliable cameras and USB-C",
    skipIf: "You want a 120Hz ProMotion screen or faster than 20W charging",
    buyerFeedbackSummary: {
      overview:
        "Upgraders moving from older 60Hz iPhones praise the smoother contoured frame, natural 48MP daylight and 2x portrait shots, and the convenience of single-cable USB-C travel. Power users switching from Android flagships occasionally miss a 120Hz screen and faster wired charging.",
      praisedFor: [
        "Consistent 48MP detail and reliable video stabilization",
        "Contoured matte-glass back feels noticeably more comfortable one-handed",
        "USB-C eliminates carrying a separate Lightning cable",
      ],
      commonComplaints: [
        "60Hz panel feels less fluid if you are used to 120Hz displays",
        "20W wired top-up takes ~90 minutes for a full charge",
      ],
    },
  },
  {
    id: "B07P8P2V34",
    name: "Borosil Hydra Coffeemate 300 ml Stainless Steel Insulated Flask",
    category: "Home & Kitchen",
    price: "799",
    mrp: "1,095",
    rating: 4.3,
    ratingCount: 7850,
    image: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800&auto=format&fit=crop&q=80",
    image1: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800&auto=format&fit=crop&q=80",
    url: "https://www.amazon.in/dp/B07P8P2V34",
    editorBadge: "Daily Essential",
    shortDetail: "Double Wall Vacuum 304 Stainless Steel • 8H Hot / 14H Cold • Leak-Proof Push Spout",
    summary:
      "A double-walled, vacuum-insulated food-grade 304 stainless steel travel mug engineered to keep beverages hot for up to 8 hours or iced for up to 14 hours without sweating or flavor transfer.",
    pros: [
      "Copper coating inside insulation chamber maximizes temperature retention",
      "Compact 300ml footprint fits comfortably in automobile cup holders",
      "BPA-free leak-proof lid with ergonomic push-button spout",
    ],
    cons: [
      "300ml volume is tailored for espresso or tea rather than full-day hydration",
      "Hand washing recommended to preserve exterior matte powder coat",
    ],
    whoItsFor:
      "Office professionals, university commuters, and coffee lovers needing spill-free portability.",
    specs: {
      "Capacity": "300 ml",
      "Material": "Food Grade 304 Stainless Steel (Inside & Outside)",
      "Thermal Insulation": "8 Hours Hot, 14 Hours Cold",
      "Lid Mechanism": "100% Leak-Proof Push-Button Sipper Lid",
      "Warranty": "1 Year Manufacturer Warranty on heat retention",
    },
    reviewedBy: "rohan-deshmukh",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.5,
    verdictLine: "Spill-proof 304 steel mug sized for car cup holders",
    bestFor: "Commuters carrying filter coffee or chai to work without leaks",
    skipIf: "You need 500ml+ capacity for all-day hydration",
    buyerFeedbackSummary: {
      overview:
        "Daily commuters report dependable 4–6 hour heat retention for filter coffee and masala chai, with zero leaks in laptop backpacks. Some buyers wish for a larger 450–500ml option for longer road trips.",
      praisedFor: [
        "Fits standard car cup holders cleanly without rattling",
        "Leak-proof locking lid stays dry inside commuter bags",
        "304 steel interior avoids metallic aftertaste",
      ],
      commonComplaints: [
        "300ml capacity finishes quickly for heavy coffee drinkers",
        "Matte exterior should be hand-washed rather than dishwashed",
      ],
    },
  },
  {
    id: "B09V7M6S22",
    name: "The 5 Types of Wealth: Transformative Guide to True Freedom",
    category: "Books & Mindset",
    price: "499",
    mrp: "799",
    rating: 4.7,
    ratingCount: 3120,
    image: "https://m.media-amazon.com/images/I/71sBtM3Yi5L._SL1500_.jpg",
    image1: "https://m.media-amazon.com/images/I/81bsw6fnUiL._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B09V7M6S22",
    editorBadge: "Editor Recommended",
    shortDetail: "Sahil Bloom's Practical Framework • Time, Money, Health, Relationships & Purpose",
    summary:
      "An insightful practical playbook by Sahil Bloom exploring how genuine life fulfillment hinges on balancing five pillars: financial, time, social, mental, and physical wealth.",
    pros: [
      "Actionable frameworks replacing vague motivational rhetoric",
      "Includes self-assessment matrices and habit design exercises",
      "Accessible prose suitable for early career to veteran professionals",
    ],
    cons: [
      "Several concepts overlap with classic productivity literature",
      "Requires consistent long-term journal practice to reap full benefit",
    ],
    whoItsFor:
      "Readers, career professionals, and entrepreneurs seeking holistic personal growth and time mastery.",
    specs: {
      "Format": "Paperback / Hardcover",
      "Author": "Sahil Bloom",
      "Language": "English",
      "Publisher": "Portfolio / Penguin",
      "Print Length": "288 Pages",
    },
    reviewedBy: "rohan-deshmukh",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.4,
    verdictLine: "Actionable 5-pillar audit for balancing time and career",
    bestFor: "Early-to-mid career professionals rethinking work-life priorities",
    skipIf: "You have already read several modern habit/finance playbooks",
    buyerFeedbackSummary: {
      overview:
        "Readers appreciate the structured five-pillar framework and practical audit prompts rather than vague anecdotes. Readers well-versed in modern productivity books note familiar core themes presented in a clear workbook style.",
      praisedFor: [
        "Clear, practical questions for auditing time vs income tradeoffs",
        "Easy-to-read chapters suitable for short daily reading",
      ],
      commonComplaints: [
        "Some ideas overlap with existing personal finance and habit books",
      ],
    },
  },
  {
    id: "B09G9FPHP6",
    name: "Sony WH-1000XM5 Wireless Active Noise Cancelling Headphones",
    category: "Audio & Wearables",
    price: "28,990",
    mrp: "34,990",
    rating: 4.5,
    ratingCount: 11400,
    image: "https://m.media-amazon.com/images/I/61+btxzpfDL._SL1500_.jpg",
    image1: "https://m.media-amazon.com/images/I/51SKmu2G9FL._SL1500_.jpg",
    image2: "https://m.media-amazon.com/images/I/71o8Q5XJS5L._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B09G9FPHP6",
    editorBadge: "Audiophile Pick",
    shortDetail: "Dual Processor V1 + QN1 • 8 Microphones Auto NC • 30H Battery • LDAC Hi-Res Audio",
    summary:
      "Sony's premier noise-cancelling over-ear headset utilizes an Integrated Processor V1 and HD Noise Cancelling Processor QN1 with 8 microphones to deliver class-leading silence in chaotic surroundings.",
    pros: [
      "Industry-benchmark active noise cancelling attenuates high-frequency chatter and plane drone",
      "Up to 30 hours of continuous wireless playback with rapid charging",
      "Multipoint Bluetooth connects simultaneously to phone and laptop",
    ],
    cons: [
      "Does not fold into a compact ball like its predecessor XM4",
      "Premium price bracket requires dedicated budget commitment",
    ],
    whoItsFor:
      "Frequent flyers, hybrid office workers, and music lovers demanding pristine isolation and call clarity.",
    specs: {
      "Noise Cancellation": "Dual Processors (QN1 + V1) with 8 Microphones Auto Optimizer",
      "Battery Life": "Up to 30 Hours (NC On) / 40 Hours (NC Off)",
      "Audio Codecs": "LDAC, AAC, SBC (Hi-Res Audio Wireless Certified)",
      "Multipoint Connection": "Yes, seamless dual-device pairing",
      "Weight": "250g Ultra-Comfortable Soft Fit Leather",
    },
    reviewedBy: "aravind-nair",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 9.2,
    verdictLine: "Class-leading ANC silence for flights and noisy offices",
    bestFor: "Frequent flyers and hybrid workers who want maximum noise isolation",
    skipIf: "You want headphones that fold compactly into a coat pocket",
    buyerFeedbackSummary: {
      overview:
        "Frequent flyers and hybrid workers rank the XM5 among the quietest over-ear ANC headphones available, especially for cancelling cabin drone and office chatter. Owners switching from the XM4 most often note the non-folding headband requires a slightly larger bag sleeve.",
      praisedFor: [
        "Top-tier active noise cancellation across flights, trains, and offices",
        "Clear voice pickup on Zoom and Teams calls",
        "Reliable two-device Bluetooth multipoint switching",
      ],
      commonComplaints: [
        "Ear cups swivel flat but do not fold inward into a compact pouch",
        "Faux-leather earpads can feel warm in humid non-AC weather",
      ],
    },
  },
  {
    id: "B0C7771Z11",
    name: "OnePlus Nord CE 3 Lite 5G (8GB RAM, 128GB Storage)",
    category: "Mobiles & Tech",
    price: "17,499",
    mrp: "19,999",
    rating: 4.2,
    ratingCount: 48900,
    image: "https://m.media-amazon.com/images/I/61QRgOgBx0L._SL1500_.jpg",
    image1: "https://m.media-amazon.com/images/I/71K84j2O8wL._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B0C7771Z11",
    editorBadge: "Mid-Range Champ",
    shortDetail: "108MP Camera with 3x Lossless Zoom • 67W SUPERVOOC • 5000mAh Battery • 120Hz FHD+",
    summary:
      "An aggressive mid-tier smartphone featuring a 108MP primary camera, 67W SUPERVOOC high-speed flash charging, dual stereo speakers, and a smooth 120Hz refresh display.",
    pros: [
      "67W fast charging restores 80% battery in approximately 30 minutes",
      "Fluid 120Hz display keeps UI scrolling snappy and responsive",
      "Expandable virtual RAM keeps background apps active without stutter",
    ],
    cons: [
      "Display panel is IPS LCD rather than deep-black AMOLED",
      "Low-light camera processing relies on software sharpening",
    ],
    whoItsFor:
      "Users wanting 5G readiness, stellar battery replenishment, and reliable everyday multitasking on a sensible budget.",
    specs: {
      "Display": "6.72-inch 120Hz Adaptive Refresh FHD+ Display",
      "Processor": "Qualcomm Snapdragon 695 5G",
      "Rear Camera": "108MP Main + 2MP Depth + 2MP Macro",
      "Battery & Charge": "5000 mAh with 67W SUPERVOOC fast charging",
      "Audio": "Dual Stereo Speakers with 200% Ultra Volume Mode",
    },
    reviewedBy: "aravind-nair",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.0,
    verdictLine: "Clean OxygenOS and 67W fast charging under ₹18,000",
    bestFor: "Everyday buyers wanting fast charging and ad-free software",
    skipIf: "You prioritize an AMOLED screen or OIS low-light camera",
    buyerFeedbackSummary: {
      overview:
        "Everyday buyers value the fast 67W charger included in the box, clean OxygenOS interface, and dependable battery endurance. Camera enthusiasts note that the 108MP sensor shines in daylight but softens indoors compared to OIS-equipped rivals.",
      praisedFor: [
        "Fast 67W charging tops up quickly before work or classes",
        "Clean UI without heavy pre-installed ad bloat",
        "Dual stereo speakers get noticeably loud for media",
      ],
      commonComplaints: [
        "IPS LCD panel lacks the deep contrast of AMOLED screens",
        "No ultrawide lens or optical image stabilization for night photos",
      ],
    },
  },
  {
    id: "B0C9J7SML8",
    name: "Lenovo IdeaPad Slim 3 12th Gen Intel Core i5 Laptop (16GB/512GB)",
    category: "Computers & Tech",
    price: "46,990",
    mrp: "68,990",
    rating: 4.1,
    ratingCount: 6200,
    image: "https://m.media-amazon.com/images/I/61q6x-ll5FL._SL1000_.jpg",
    image1: "https://m.media-amazon.com/images/I/71TPda7cwUL._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B0C9J7SML8",
    editorBadge: "Productivity Choice",
    shortDetail: "Intel Core i5-1235U • 16GB DDR4 RAM • 512GB NVMe SSD • 15.6'' FHD Anti-Glare",
    summary:
      "A slim, lightweight laptop built for university coursework, coding, and remote workplace tasks. Boasts a 12th Gen Intel Core i5 processor paired with 16GB RAM and a rapid NVMe solid state drive.",
    pros: [
      "Generous 16GB DDR4 memory handles dozens of browser tabs and spreadsheets smoothly",
      "Anti-glare FHD display reduces eye fatigue during extended screen work",
      "Physical webcam privacy shutter for enhanced security",
    ],
    cons: [
      "Keyboard backlighting brightness is basic",
      "Integrated Intel graphics suited for productivity rather than heavy 3D gaming",
    ],
    whoItsFor:
      "Students, corporate telecommuters, and developers seeking dependable compute speed in a 1.6kg portable chassis.",
    specs: {
      "Processor": "12th Gen Intel Core i5-1235U (10 Cores, up to 4.4 GHz)",
      "Memory & Storage": "16GB RAM DDR4-3200 + 512GB SSD M.2 PCIe 4.0",
      "Operating System": "Windows 11 Home + MS Office Home & Student 2021",
      "Display": "15.6-inch FHD (1920x1080) 250 nits Anti-Glare",
      "Battery Life": "Up to 6 Hours with Rapid Charge Boost (2 hours run on 15-min charge)",
    },
    reviewedBy: "meera-iyer",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.4,
    verdictLine: "Dependable 16GB/512GB coding & college workhorse under ₹50K",
    bestFor: "Students and developers needing 16GB RAM out of the box",
    skipIf: "You work outdoors in bright sunlight or edit heavy 3D/GPU renders",
    buyerFeedbackSummary: {
      overview:
        "Students and developers appreciate the 16GB RAM + 512GB NVMe SSD configuration at a mid-range price, enabling smooth multitasking across browser tabs and code editors. Buyers note the 250-nit TN/IPS anti-glare panel is best suited for indoor desks rather than bright outdoor cafes.",
      praisedFor: [
        "16GB RAM handles VS Code, browser tabs, and office suites smoothly",
        "Quiet thermals during everyday study and coding tasks",
        "Built-in physical webcam privacy shutter",
      ],
      commonComplaints: [
        "250-nit screen brightness feels dim near sunny windows",
        "Speakers are modest and better paired with headphones for movies",
      ],
    },
  },
  {
    id: "B09B8WHR9V",
    name: "Boult Audio Z40 True Wireless Earbuds with 60H Playtime",
    category: "Audio & Wearables",
    price: "999",
    mrp: "4,999",
    rating: 4.0,
    ratingCount: 82300,
    image: "https://m.media-amazon.com/images/I/61y2VVWcGBL._SL1500_.jpg",
    image1: "https://m.media-amazon.com/images/I/51HBom8xz7L._SL1100_.jpg",
    url: "https://www.amazon.in/dp/B09B8WHR9V",
    editorBadge: "Endurance Pick",
    shortDetail: "BoomX 10mm Drivers • 60H Massive Playtime • Zen Quad Mic ENC • 45ms Ultra-Low Latency",
    summary:
      "Engineered for marathon playback, the Boult Audio Z40 offers up to 60 total hours of listening with its Zen Mode ENC quad-mic setup for filtering ambient background noise during calls.",
    pros: [
      "Staggering 60 hours total endurance between recharges",
      "Low-latency 45ms gaming combat mode reduces audio lag",
      "IPX5 sweat and splash resistance protects against heavy workouts",
    ],
    cons: [
      "Touch sensors require precise taps to avoid accidental pauses",
      "Case finish is glossy and prone to micro-scratches",
    ],
    whoItsFor:
      "Heavy podcast listeners, gamers, and mobile callers needing maximum days between charges.",
    specs: {
      "Battery Playtime": "60 Hours total playtime with Lightning Boult charging",
      "Gaming Mode": "45ms Low Latency Combat Gaming Mode",
      "Driver": "10mm Rich Bass BoomX Tech Drivers",
      "Water Resistance": "IPX5 Sweat & Water Resistant",
      "Connectivity": "Bluetooth 5.3 with Blink & Pair tech",
    },
    reviewedBy: "aravind-nair",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 8.2,
    verdictLine: "Standout 60-hour endurance under ₹1,000",
    bestFor: "Podcast listeners and budget buyers who hate frequent charging",
    skipIf: "You dislike sensitive capacitive touch controls",
    buyerFeedbackSummary: {
      overview:
        "Budget shoppers pick the Z40 mainly for its multi-week total standby endurance and punchy bass under ₹1,000. Users mention that capacitive touch zones can be sensitive when adjusting fit.",
      praisedFor: [
        "Long 60-hour combined endurance minimizes weekly charging",
        "IPX5 splash protection holds up well in humid workouts",
        "Low-latency mode helps reduce delay in casual mobile games",
      ],
      commonComplaints: [
        "Touch controls trigger easily when repositioning earbuds",
        "Glossy plastic case shows fingerprints and light scratches",
      ],
    },
  },
  {
    id: "B0BHMR195H",
    name: "Noise ColorFit Pulse Grand Smart Watch with 1.69'' HD Display",
    category: "Audio & Wearables",
    price: "1,299",
    mrp: "3,999",
    rating: 4.1,
    ratingCount: 96500,
    image: "https://m.media-amazon.com/images/I/61epn29QG0L._SL1500_.jpg",
    image1: "https://m.media-amazon.com/images/I/61SSVxTSs3L._SL1500_.jpg",
    url: "https://www.amazon.in/dp/B0BHMR195H",
    editorBadge: "Fitness Value",
    shortDetail: "1.69'' Vibrant Curved LCD • 24/7 Heart & SpO2 • 60 Sports Modes • 150+ Watch Faces",
    summary:
      "A feature-packed wellness companion offering continuous 24/7 heart rate monitoring, blood oxygen (SpO2) tracking, 60 sports modes, and customizable watch faces on a vibrant 1.69-inch curved LCD.",
    pros: [
      "Quick charge system yields 25 hours of battery life in only 15 minutes",
      "Lightweight silicone strap ensures comfortable overnight sleep tracking",
      "IP68 waterproof certification withstands sweat, rain, and hand washing",
    ],
    cons: [
      "No standalone GPS; relies on paired smartphone for route mapping",
      "Notification interactions are view-only without keyboard reply",
    ],
    whoItsFor:
      "Fitness beginners, runners, and individuals wanting continuous health telemetry on their wrist.",
    specs: {
      "Display": "1.69-inch Color Curved Display",
      "Health Sensors": "Optical Heart Rate, Blood Oxygen SpO2, Sleep Tracker, Stress Monitor",
      "Sports Modes": "60 Distinct Workout Profiles",
      "Battery Life": "Up to 7 Days typical usage (15 min charge = 1 day backup)",
      "Protection": "IP68 Water & Dust Resistant",
    },
    reviewedBy: "rohan-deshmukh",
    lastUpdated: DEFAULT_LAST_UPDATED,
    priceTimestamp: DEFAULT_PRICE_AS_OF,
    yearnitScore: 7.9,
    verdictLine: "Lightweight step & sleep tracker with 5–6 day battery",
    bestFor: "Fitness beginners tracking daily steps, workouts, and sleep on a budget",
    skipIf: "You need onboard GPS or Bluetooth calling from your wrist",
    buyerFeedbackSummary: {
      overview:
        "First-time smartwatch buyers like the lightweight silicone strap, reliable step/sleep logging, and 5–7 day real-world battery backup. Buyers looking for onboard GPS or Bluetooth voice calling should look one tier higher.",
      praisedFor: [
        "Comfortable enough for overnight sleep tracking",
        "Consistent 5+ days battery life on typical notification usage",
        "Clean companion app for basic workout and step trends",
      ],
      commonComplaints: [
        "No built-in GPS; relies on your phone for outdoor route maps",
        "Notifications are view-only with no quick-reply support",
      ],
    },
  },
];

export function getCustomProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("yearnit_custom_products");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Failed to read custom products from localStorage:", err);
  }
  return [];
}

export function getDeletedProductIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("yearnit_deleted_products");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((id: string) => String(id).trim().toUpperCase());
    }
  } catch (err) {
    console.warn("Failed to read deleted product IDs from localStorage:", err);
  }
  return [];
}

export function saveCustomProduct(product: Product): void {
  if (typeof window === "undefined") return;
  const existing = getCustomProducts();
  const cleanId = product.id.trim();
  const filtered = existing.filter((p) => p.id.toUpperCase() !== cleanId.toUpperCase());
  const updated = [{ ...product, id: cleanId }, ...filtered];
  try {
    localStorage.setItem("yearnit_custom_products", JSON.stringify(updated));
  } catch (err) {
    console.warn("Failed to save custom product to localStorage:", err);
  }

  // Remove from deleted list if it was previously deleted
  const deleted = getDeletedProductIds();
  if (deleted.includes(cleanId.toUpperCase())) {
    const updatedDeleted = deleted.filter((id) => id !== cleanId.toUpperCase());
    try {
      localStorage.setItem("yearnit_deleted_products", JSON.stringify(updatedDeleted));
    } catch (err) {
      console.warn("Failed to update deleted products in localStorage:", err);
    }
  }

  window.dispatchEvent(new Event("catalogUpdated"));
}

export function deleteProduct(productId: string): void {
  if (typeof window === "undefined" || !productId) return;
  const cleanId = productId.trim().toUpperCase();

  // 1. Remove from custom products
  const existing = getCustomProducts();
  const updatedCustom = existing.filter((p) => p.id.toUpperCase() !== cleanId);
  try {
    localStorage.setItem("yearnit_custom_products", JSON.stringify(updatedCustom));
  } catch (err) {
    console.warn("Failed to remove custom product from localStorage:", err);
  }

  // 2. Add to deleted IDs set so curated items are also removed
  const deleted = getDeletedProductIds();
  if (!deleted.includes(cleanId)) {
    const updatedDeleted = [...deleted, cleanId];
    try {
      localStorage.setItem("yearnit_deleted_products", JSON.stringify(updatedDeleted));
    } catch (err) {
      console.warn("Failed to save deleted product to localStorage:", err);
    }
  }

  window.dispatchEvent(new Event("catalogUpdated"));
}

export function deleteMultipleProducts(productIds: string[]): void {
  if (typeof window === "undefined" || !productIds.length) return;
  const cleanIds = new Set(productIds.map((id) => id.trim().toUpperCase()));

  // 1. Remove from custom products
  const existing = getCustomProducts();
  const updatedCustom = existing.filter((p) => !cleanIds.has(p.id.toUpperCase()));
  try {
    localStorage.setItem("yearnit_custom_products", JSON.stringify(updatedCustom));
  } catch (err) {
    console.warn("Failed to remove custom products from localStorage:", err);
  }

  // 2. Add to deleted IDs set
  const deleted = getDeletedProductIds();
  const deletedSet = new Set(deleted);
  cleanIds.forEach((id) => deletedSet.add(id));
  try {
    localStorage.setItem("yearnit_deleted_products", JSON.stringify(Array.from(deletedSet)));
  } catch (err) {
    console.warn("Failed to save deleted products to localStorage:", err);
  }

  window.dispatchEvent(new Event("catalogUpdated"));
}

export function removeCustomProduct(productId: string): void {
  deleteProduct(productId);
}

export function restoreProduct(productId: string): void {
  if (typeof window === "undefined" || !productId) return;
  const cleanId = productId.trim().toUpperCase();
  const deleted = getDeletedProductIds();
  const updatedDeleted = deleted.filter((id) => id !== cleanId);
  try {
    localStorage.setItem("yearnit_deleted_products", JSON.stringify(updatedDeleted));
  } catch (err) {
    console.warn("Failed to restore product in localStorage:", err);
  }
  window.dispatchEvent(new Event("catalogUpdated"));
}

export function resetCatalogToDefaults(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("yearnit_deleted_products");
  } catch (err) {
    console.warn("Failed to reset deleted products in localStorage:", err);
  }
  window.dispatchEvent(new Event("catalogUpdated"));
}

function getProductDedupeKeys(p: Product): string[] {
  const keys: string[] = [];
  const idUpper = String(p.id || "").trim().toUpperCase();
  if (idUpper) keys.push(`id:${idUpper}`);

  const urlAsin = extractAsin(p.url || "");
  if (urlAsin) keys.push(`asin:${urlAsin.toUpperCase()}`);

  const nameSlug = slugifyProductName(p.name, 70);
  if (nameSlug) keys.push(`slug:${nameSlug}`);

  // No "first three words" key: it merged different models ("Apple MacBook Air M2" vs "M3",
  // "OnePlus Nord CE 4" vs "CE 3 Lite"), giving one the other's review or hiding it entirely.
  return keys;
}

export function getAllCatalogProducts(): Product[] {
  const deletedIds = new Set(getDeletedProductIds());
  const custom = getCustomProducts().filter((p) => !deletedIds.has(p.id.toUpperCase()));
  const curatedByKey = new Map<string, Product>();
  for (const cp of CURATED_PRODUCTS) {
    for (const k of getProductDedupeKeys(cp)) {
      curatedByKey.set(k, cp);
    }
  }

  const seenKeys = new Set<string>();
  const result: Product[] = [];

  // Prefer custom rows enriched with curated metadata, avoiding duplicate listings
  for (const item of custom) {
    const keys = getProductDedupeKeys(item);
    const curatedMatch = keys.map((k) => curatedByKey.get(k)).find(Boolean);

    const enriched: Product = curatedMatch
      ? {
          ...curatedMatch,
          ...item,
          id: curatedMatch.id,
          dbId: item.dbId || item.id,
          category:
            item.category && item.category !== "Consumer Electronics"
              ? item.category
              : curatedMatch.category,
          rating: item.rating || curatedMatch.rating,
          ratingCount: item.ratingCount || curatedMatch.ratingCount,
          pros: item.pros && item.pros.length > 0 ? item.pros : curatedMatch.pros,
          cons: item.cons && item.cons.length > 0 ? item.cons : curatedMatch.cons,
          specs: item.specs && Object.keys(item.specs).length > 0 ? item.specs : curatedMatch.specs,
          summary: item.summary || curatedMatch.summary,
          shortDetail: item.shortDetail || curatedMatch.shortDetail,
          whoItsFor: item.whoItsFor || curatedMatch.whoItsFor,
          buyerFeedbackSummary: item.buyerFeedbackSummary || curatedMatch.buyerFeedbackSummary,
          yearnitScore: item.yearnitScore ?? curatedMatch.yearnitScore,
          verdictLine: item.verdictLine || curatedMatch.verdictLine,
          bestFor: item.bestFor || curatedMatch.bestFor,
          skipIf: item.skipIf || curatedMatch.skipIf,
          reviewedBy: item.reviewedBy || curatedMatch.reviewedBy,
          lastUpdated: item.lastUpdated || curatedMatch.lastUpdated,
          priceTimestamp: item.priceTimestamp || curatedMatch.priceTimestamp,
        }
      : {
          ...item,
          category:
            item.category && item.category !== "Consumer Electronics"
              ? item.category
              : inferProductCategory(item.name),
          priceTimestamp: item.priceTimestamp || DEFAULT_PRICE_AS_OF,
        };

    const enrichedKeys = getProductDedupeKeys(enriched);
    if (enrichedKeys.some((k) => seenKeys.has(k))) continue;
    enrichedKeys.forEach((k) => seenKeys.add(k));
    result.push(enriched);
  }

  for (const cp of CURATED_PRODUCTS) {
    if (deletedIds.has(cp.id.toUpperCase())) continue;
    const keys = getProductDedupeKeys(cp);
    if (keys.some((k) => seenKeys.has(k))) continue;
    keys.forEach((k) => seenKeys.add(k));
    result.push(cp);
  }

  return result;
}

export function getProductById(idOrSlug: string): Product | undefined {
  if (!idOrSlug) return undefined;
  let clean = idOrSlug.trim();
  try {
    clean = decodeURIComponent(clean).trim();
  } catch {
    // Keep raw string
  }
  if (!clean) return undefined;

  const catalog = getAllCatalogProducts();
  const candidates = extractProductIdCandidates(clean);
  const candidateSet = new Set(candidates.map((c) => c.toUpperCase()));

  // 1. Exact ID match against extracted candidates (handles both raw IDs and <slug>-<id>)
  for (const cand of candidates) {
    const upper = cand.toUpperCase();
    const match = catalog.find((p) => p.id.toUpperCase() === upper);
    if (match) return match;
  }

  // 2. Suffix match for custom IDs containing arbitrary hyphens (e.g. <slug>-<custom-id>)
  const cleanUpper = clean.toUpperCase();
  const suffixMatch = catalog.find(
    (p) =>
      candidateSet.has(p.id.toUpperCase()) ||
      cleanUpper.endsWith(`-${p.id.toUpperCase()}`)
  );
  if (suffixMatch) return suffixMatch;

  // 3. Full slug or name-only slug match
  const cleanLower = clean.toLowerCase();
  return catalog.find(
    (p) =>
      buildProductSlug(p).toLowerCase() === cleanLower ||
      slugifyProductName(p.name) === cleanLower
  );
}

export function getRelatedProducts(productId: string, category?: string, limit: number = 4): Product[] {
  return getAllCatalogProducts().filter((p) => p.id !== productId && (!category || p.category === category)).slice(0, limit);
}

interface SupabaseProductRow {
  id?: string;
  name?: string;
  price?: string | null;
  mrp?: string | null;
  image?: string;
  image1?: string | null;
  image2?: string | null;
  url?: string;
  category?: string | null;
  yearnit_score?: number | null;
  verdict_line?: string | null;
  best_for?: string | null;
  skip_if?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

function formatRowTimestamp(iso?: string | null): string {
  if (!iso) return DEFAULT_PRICE_AS_OF;
  try {
    const dt = new Date(iso);
    if (isNaN(dt.getTime())) return DEFAULT_PRICE_AS_OF;
    return (
      dt.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      }) + " IST"
    );
  } catch {
    return DEFAULT_PRICE_AS_OF;
  }
}

/**
 * Convert a Supabase row into a Product, keeping any richer local fields
 * (category, pros, cons, specs...) and inferring accurate categories instead
 * of tagging non-electronics items as "Consumer Electronics".
 */
function rowToProduct(r: SupabaseProductRow, prev?: Product): Product {
  const name = String(r.name).trim();
  const prevCat =
    prev?.category && prev.category !== "Consumer Electronics" ? prev.category : undefined;
  const rowCat =
    r.category && r.category !== "Consumer Electronics" ? String(r.category).trim() : undefined;

  return {
    id: String(r.id).trim(),
    name,
    price: r.price ? String(r.price).trim() : prev?.price || undefined,
    mrp: r.mrp ? String(r.mrp).trim() : prev?.mrp || undefined,
    image: String(r.image || prev?.image || "").trim(),
    image1: r.image1 ? String(r.image1).trim() : prev?.image1 || undefined,
    image2: r.image2 ? String(r.image2).trim() : prev?.image2 || undefined,
    url: r.url ? String(r.url).trim() : prev?.url || "https://www.amazon.in",
    category: rowCat || prevCat || inferProductCategory(name),
    editorBadge: prev?.editorBadge,
    shortDetail: prev?.shortDetail,
    summary: prev?.summary,
    pros: prev?.pros,
    cons: prev?.cons,
    whoItsFor: prev?.whoItsFor,
    specs: prev?.specs,
    buyerFeedbackSummary: prev?.buyerFeedbackSummary,
    yearnitScore:
      typeof r.yearnit_score === "number" ? r.yearnit_score : prev?.yearnitScore,
    verdictLine: r.verdict_line ? String(r.verdict_line).trim() : prev?.verdictLine,
    bestFor: r.best_for ? String(r.best_for).trim() : prev?.bestFor,
    skipIf: r.skip_if ? String(r.skip_if).trim() : prev?.skipIf,
    reviewedBy: prev?.reviewedBy,
    lastUpdated: prev?.lastUpdated || DEFAULT_LAST_UPDATED,
    // The row's own time wins: keeping the first cached value froze "Price as of" while the price changed.
    priceTimestamp:
      r.updated_at || r.created_at
        ? formatRowTimestamp(r.updated_at || r.created_at)
        : prev?.priceTimestamp || DEFAULT_PRICE_AS_OF,
    // Fields the row doesn't carry: keep what we had instead of wiping them on every sync.
    rating: prev?.rating,
    ratingCount: prev?.ratingCount,
    additionalImages: prev?.additionalImages,
    dbId: prev?.dbId,
    isLivePrice: prev?.isLivePrice,
  };
}

const SERVER_IDS_KEY = "yearnit_server_product_ids";

/** Ids that the server returned on the last successful sync (to detect server-side deletes). */
function getLastServerIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SERVER_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

let lastSyncAt = 0;

/**
 * Synchronize custom products from Supabase database into local catalog cache.
 * Never throws; returns the cached products when the server can't be reached.
 */
export async function syncProductsFromSupabase(): Promise<Product[]> {
  return (await trySyncProducts()).products;
}

/**
 * Same as syncProductsFromSupabase, but also says whether the server answered,
 * so callers can retry later after a failure.
 */
export async function trySyncProducts(): Promise<{ ok: boolean; products: Product[] }> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    let rows: SupabaseProductRow[] | null = data;

    // Fallback to direct REST endpoint if SDK call returns error or null
    if (error || !rows) {
      try {
        const res = await fetch(`${supabaseUrl}/rest/v1/products?select=*&order=created_at.desc`, {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
        });
        if (res.ok) {
          rows = (await res.json()) as SupabaseProductRow[];
        }
      } catch (restErr) {
        console.warn("Direct REST fallback failed:", restErr);
      }
    }

    if (Array.isArray(rows)) {
      const existing = getCustomProducts();
      const existingMap = new Map(existing.map((p) => [p.id.toUpperCase(), p]));
      const deletedIds = new Set(getDeletedProductIds());
      const previousServerIds = getLastServerIds();
      const serverIds = new Set<string>();

      rows.forEach((r: SupabaseProductRow) => {
        if (!r.id || !r.name) return;
        const key = String(r.id).trim().toUpperCase();
        serverIds.add(key);
        if (deletedIds.has(key)) return;

        existingMap.set(key, rowToProduct(r, existingMap.get(key)));
      });

      // A product the server listed last time but not now was deleted there: drop it here too.
      // Products the server has never listed (local-only drafts) are kept.
      for (const key of previousServerIds) {
        if (!serverIds.has(key)) existingMap.delete(key);
      }

      const merged = Array.from(existingMap.values());
      try {
        localStorage.setItem("yearnit_custom_products", JSON.stringify(merged));
        localStorage.setItem(SERVER_IDS_KEY, JSON.stringify([...serverIds]));
      } catch (e) {
        console.warn("Failed to persist synced products to localStorage:", e);
      }

      lastSyncAt = Date.now();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("catalogUpdated"));
      }
      return { ok: true, products: merged };
    }
  } catch (err) {
    console.warn("Notice: Supabase product sync skipped:", err);
  }

  return { ok: false, products: getCustomProducts() };
}

/**
 * Fetch ONE product row straight from Supabase by id.
 * Tries the SDK first, then the REST endpoint (exact match, then case-insensitive).
 */
async function fetchProductRowById(cleanId: string): Promise<SupabaseProductRow | null> {
  // 1. SDK exact match
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", cleanId)
      .limit(1);
    if (!error && Array.isArray(data) && data.length > 0) {
      return data[0] as SupabaseProductRow;
    }
  } catch (err) {
    console.warn("Supabase single-product fetch failed:", err);
  }

  // 2. REST fallback (exact, then case-insensitive)
  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };
  for (const filter of [`eq.${cleanId}`, `ilike.${cleanId}`]) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?select=*&id=${encodeURIComponent(filter)}&limit=1`,
        { headers }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseProductRow[];
        if (Array.isArray(rows) && rows.length > 0) return rows[0];
      }
    } catch (restErr) {
      console.warn("Supabase REST single-product fallback failed:", restErr);
    }
  }

  return null;
}

/**
 * Resolve a product by id even when the local cache is empty
 * (e.g. someone opens a shared link in a fresh browser).
 *
 * Order: local cache -> Supabase single-row fetch -> full catalog sync.
 */
export async function getProductByIdAsync(idOrSlug: string): Promise<Product | undefined> {
  if (!idOrSlug) return undefined;

  // 1. Already in cache / curated list
  const cached = getProductById(idOrSlug);
  if (cached) return cached;

  const candidates = extractProductIdCandidates(idOrSlug);
  if (candidates.length === 0) return undefined;

  const deletedSet = new Set(getDeletedProductIds());
  if (candidates.some((c) => deletedSet.has(c.toUpperCase()))) return undefined;

  // 2. Fetch just this product from Supabase trying extracted ID candidates first
  for (const cand of candidates.slice(0, 3)) {
    const row = await fetchProductRowById(cand);
    if (row && row.id && row.name) {
      const prev = getCustomProducts().find(
        (p) => p.id.toUpperCase() === String(row.id).trim().toUpperCase()
      );
      const product = rowToProduct(row, prev);

      // Cache it so the next visit is instant
      try {
        const others = getCustomProducts().filter(
          (p) => p.id.toUpperCase() !== product.id.toUpperCase()
        );
        localStorage.setItem("yearnit_custom_products", JSON.stringify([product, ...others]));
      } catch (e) {
        console.warn("Failed to cache fetched product:", e);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("catalogUpdated"));
      }
      return product;
    }
  }

  // 3. Last resort: sync the whole catalog, then look again (supports arbitrary slug/hyphen IDs).
  // Skipped when a full sync ran in the last 5 minutes, so unknown slugs (bots, typos)
  // don't each cost a full table download.
  if (Date.now() - lastSyncAt > 5 * 60_000) {
    await syncProductsFromSupabase();
  }
  return getProductById(idOrSlug);
}