interface CategoryRule {
  readonly category: string;
  readonly keywords: readonly string[];
}

export const CATEGORY_RULES: readonly CategoryRule[] = [
  {
    category: "Books & Mindset",
    keywords: [
      "book",
      "paperback",
      "hardcover",
      "novel",
      "edition",
      "author",
      "wealth",
      "atomic habits",
      "mindset",
      "psychology",
      "biography",
      "workbook",
    ],
  },
  {
    category: "Health & Wellness",
    keywords: [
      "fish oil",
      "omega",
      "omega-3",
      "capsule",
      "softgel",
      "vitamin",
      "supplement",
      "whey",
      "protein",
      "creatine",
      "probiotic",
      "multivitamin",
      "nutrition",
      "tablet",
    ],
  },
  {
    category: "Automotive & Riding",
    keywords: [
      "helmet",
      "studds",
      "vega",
      "steelbird",
      "axor",
      "visor",
      "riding",
      "motorcycle",
      "scooter",
      "bike",
      "car charger",
      "dashcam",
    ],
  },
  {
    category: "Computers & Tech",
    keywords: [
      "laptop",
      "macbook",
      "ideapad",
      "thinkpad",
      "vivobook",
      "pavilion",
      "monitor",
      "ssd",
      "keyboard",
      "mouse",
      "router",
      "ethernet",
      "lan cable",
      "cat6",
      "cat5",
      "usb hub",
      "webcam",
    ],
  },
  {
    category: "Mobiles & Tech",
    keywords: [
      "phone",
      "mobile",
      "smartphone",
      "iphone",
      "oneplus",
      "samsung galaxy",
      "5g",
      "tablet",
      "ipad",
      "redmi",
      "realme",
      "iqoo",
      "narzo",
    ],
  },
  {
    category: "Audio & Wearables",
    keywords: [
      "earbud",
      "headphone",
      "audio",
      "tws",
      "speaker",
      "soundbar",
      "noise cancelling",
      "neckband",
      "airdopes",
      "earphone",
    ],
  },
  {
    category: "Fitness & Sports",
    keywords: [
      "fitness",
      "smartwatch",
      "smart watch",
      "band",
      "cycle",
      "dumbbell",
      "yoga",
      "sport",
      "treadmill",
      "skipping",
    ],
  },
  {
    category: "Home & Kitchen",
    keywords: [
      "cooker",
      "blender",
      "kitchen",
      "pan",
      "air fryer",
      "kettle",
      "bottle",
      "flask",
      "mug",
      "home",
      "decoration",
      "decor",
      "mixer",
      "grinder",
    ],
  },
  {
    category: "Fashion & Apparel",
    keywords: [
      "shirt",
      "t-shirt",
      "shoe",
      "sneaker",
      "jeans",
      "dress",
      "jacket",
      "costume",
      "cosplay",
      "mask",
      "apparel",
      "cloth",
      "backpack",
    ],
  },
  {
    category: "Gadgets",
    keywords: [
      "gadget",
      "charger",
      "cable",
      "power bank",
      "powerbank",
      "led",
      "adapter",
      "trimmer",
    ],
  },
];

/**
 * Infer the most accurate product category from its title/URL text.
 */
export function inferProductCategory(text: string): string {
  if (!text) return "Everyday Essentials";
  const lower = text.toLowerCase();

  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) {
        return rule.category;
      }
    }
  }

  return "Everyday Essentials";
}
