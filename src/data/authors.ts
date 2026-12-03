export interface AuthorProfile {
  id: string;
  name: string;
  role: string;
  shortBio: string;
  fullBio: string;
  expertise: string[];
  experienceYears: number;
  location: string;
  initials: string;
}

export const AUTHORS: Record<string, AuthorProfile> = {
  "aravind-nair": {
    id: "aravind-nair",
    name: "Aravind Nair",
    role: "Lead Audio & Mobile Hardware Editor",
    shortBio:
      "6+ years testing TWS earbuds, ANC headphones, and mid-range 5G phones for Indian commuters and creators.",
    fullBio:
      "Aravind leads Yearnit's audio and smartphone evaluations from Bengaluru. Over the last six years he has benchmarked more than 120 wireless audio products and budget-to-flagship smartphones, focusing on real-world call clarity in Indian traffic, charging curves, and long-term battery degradation.",
    expertise: ["True Wireless Audio", "ANC Headphones", "5G Smartphones", "Mobile Cameras"],
    experienceYears: 6,
    location: "Bengaluru, India",
    initials: "AN",
  },
  "meera-iyer": {
    id: "meera-iyer",
    name: "Meera Iyer",
    role: "Computing & Productivity Editor",
    shortBio:
      "Former software engineer reviewing student laptops, monitors, keyboards, and everyday desk hardware.",
    fullBio:
      "Meera brings eight years of software engineering and hardware benchmarking experience to Yearnit's computing guides. She evaluates laptops, monitors, power banks, and input peripherals against practical coding, college coursework, and hybrid work workloads.",
    expertise: ["Student Laptops", "External Monitors", "Mechanical Keyboards", "USB-C Power"],
    experienceYears: 8,
    location: "Chennai, India",
    initials: "MI",
  },
  "rohan-deshmukh": {
    id: "rohan-deshmukh",
    name: "Rohan Deshmukh",
    role: "Home, Wearables & Everyday Gear Reviewer",
    shortBio:
      "Evaluates fitness wearables, kitchen essentials, books, and riding gear on durability and daily value.",
    fullBio:
      "Rohan oversees Yearnit's everyday essentials, fitness wearables, home & kitchen, and wellness coverage. His reviews cross-check manufacturer claims against Indian safety standards, long-term serviceability, and post-purchase owner feedback.",
    expertise: ["Smartwatches", "Home & Kitchen", "Health & Wellness", "Everyday Essentials"],
    experienceYears: 5,
    location: "Pune, India",
    initials: "RD",
  },
};

export const AUTHOR_LIST: AuthorProfile[] = Object.values(AUTHORS);

export function getAuthorById(id?: string): AuthorProfile {
  if (id && AUTHORS[id]) return AUTHORS[id];
  return AUTHORS["aravind-nair"];
}

export function getAuthorForCategory(category?: string): AuthorProfile {
  const cat = (category || "").toLowerCase();
  if (
    cat.includes("computer") ||
    cat.includes("laptop") ||
    cat.includes("monitor") ||
    cat.includes("keyboard")
  ) {
    return AUTHORS["meera-iyer"];
  }
  if (
    cat.includes("home") ||
    cat.includes("kitchen") ||
    cat.includes("book") ||
    cat.includes("health") ||
    cat.includes("wellness") ||
    cat.includes("fitness") ||
    cat.includes("automotive") ||
    cat.includes("riding") ||
    cat.includes("fashion") ||
    cat.includes("essential")
  ) {
    return AUTHORS["rohan-deshmukh"];
  }
  return AUTHORS["aravind-nair"];
}
