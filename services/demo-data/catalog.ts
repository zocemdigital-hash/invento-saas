import type { OrganizationType } from "@prisma/client";

export const DEMO_WAREHOUSES = [
  "Main Warehouse",
  "Kitchen Storage",
  "Restaurant Storage",
  "Pool Bar",
  "Spa Storage",
] as const;

export const DEMO_CATEGORIES = [
  "Beverages",
  "Food",
  "Cleaning",
  "Housekeeping",
  "Spa",
  "Maintenance",
  "Office Supplies",
] as const;

export const DEMO_SUPPLIERS = [
  "Adriatic Food",
  "Metro Cash & Carry",
  "Coca-Cola HBC",
  "Jamnica",
  "Ledo",
  "Podravka",
  "Orbico",
  "Local Fresh Market",
  "Hotel Supplies Ltd",
  "Fresh Fish Croatia",
  "Atlantic Grupa",
  "Kras Confectionery",
  "Konzum Wholesale",
  "Heineken",
  "Ecolab Croatia",
  "Henkel Adria",
  "Vinoteka Dalmacija",
  "Mercator HIT",
  "Dalmatian Olive Oil Co.",
  "Eurospin Croatia",
] as const;

export const CATEGORY_CODES = {
  Beverages: "BEV",
  Food: "FOOD",
  Cleaning: "CLN",
  Housekeeping: "HK",
  Spa: "SPA",
  Maintenance: "MNT",
  "Office Supplies": "OFF",
} as const satisfies Record<(typeof DEMO_CATEGORIES)[number], string>;

export type DemoWarehouse = (typeof DEMO_WAREHOUSES)[number];
export type DemoCategory = (typeof DEMO_CATEGORIES)[number];

export type DemoProductTemplate = {
  name: string;
  category: DemoCategory;
  warehouse: DemoWarehouse;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
};

type ProductUnit = "pcs" | "kg" | "L" | "box" | "pack" | "bottle" | "roll" | "set";

type CategoryPriceRange = {
  purchaseMin: number;
  purchaseMax: number;
  markupMin: number;
  markupMax: number;
};

const BEVERAGE_WAREHOUSES: DemoWarehouse[] = ["Pool Bar", "Restaurant Storage"];

const CATEGORY_PRICE_RANGES: Record<DemoCategory, CategoryPriceRange> = {
  Beverages: { purchaseMin: 0.45, purchaseMax: 18, markupMin: 2.2, markupMax: 3.5 },
  Food: { purchaseMin: 1.2, purchaseMax: 42, markupMin: 1.8, markupMax: 3.2 },
  Cleaning: { purchaseMin: 2.5, purchaseMax: 28, markupMin: 1.3, markupMax: 1.8 },
  Housekeeping: { purchaseMin: 1.8, purchaseMax: 35, markupMin: 1.4, markupMax: 2.1 },
  Spa: { purchaseMin: 4.5, purchaseMax: 75, markupMin: 2, markupMax: 3.5 },
  Maintenance: { purchaseMin: 1.5, purchaseMax: 145, markupMin: 1.2, markupMax: 1.6 },
  "Office Supplies": { purchaseMin: 0.8, purchaseMax: 38, markupMin: 1.25, markupMax: 1.7 },
};

const CATEGORY_UNITS: Record<DemoCategory, ProductUnit[]> = {
  Beverages: ["bottle", "L", "pcs", "pack"],
  Food: ["kg", "pcs", "L", "box", "pack"],
  Cleaning: ["L", "pcs", "box", "pack"],
  Housekeeping: ["pcs", "roll", "set", "pack", "box"],
  Spa: ["pcs", "L", "bottle", "set", "pack"],
  Maintenance: ["pcs", "set", "box", "roll", "pack"],
  "Office Supplies": ["pcs", "box", "pack", "roll", "set"],
};

function roundPrice(value: number): number {
  return Math.round(value * 100) / 100;
}

function defaultWarehouse(category: DemoCategory, index: number): DemoWarehouse {
  switch (category) {
    case "Beverages":
      return BEVERAGE_WAREHOUSES[index % BEVERAGE_WAREHOUSES.length]!;
    case "Food":
      return "Kitchen Storage";
    case "Spa":
      return "Spa Storage";
    default:
      return "Main Warehouse";
  }
}

function priceFor(
  category: DemoCategory,
  index: number,
  unit: ProductUnit,
): { purchasePrice: number; sellingPrice: number } {
  const range = CATEGORY_PRICE_RANGES[category];
  const span = range.purchaseMax - range.purchaseMin;
  const unitFactor =
    unit === "kg" || unit === "L"
      ? 1.15
      : unit === "box" || unit === "set"
        ? 1.35
        : unit === "roll" || unit === "pack"
          ? 1.1
          : 1;
  const purchasePrice = roundPrice(
    range.purchaseMin + ((index * 17) % 100) / 100 * span * unitFactor,
  );
  const markup =
    range.markupMin +
    ((index * 13) % 100) / 100 * (range.markupMax - range.markupMin);
  return {
    purchasePrice,
    sellingPrice: roundPrice(purchasePrice * markup),
  };
}

function unitFor(category: DemoCategory, index: number): ProductUnit {
  const units = CATEGORY_UNITS[category];
  return units[index % units.length]!;
}

function expandNames(stems: string[], modifiers: string[]): string[] {
  const names: string[] = [];
  for (const stem of stems) {
    for (const modifier of modifiers) {
      names.push(`${stem} ${modifier}`.trim());
    }
  }
  return names;
}

function expandWithPrefix(prefixes: string[], items: string[]): string[] {
  const names: string[] = [];
  for (const prefix of prefixes) {
    for (const item of items) {
      names.push(`${prefix} ${item}`.trim());
    }
  }
  return names;
}

function buildCategoryProducts(
  category: DemoCategory,
  names: string[],
): DemoProductTemplate[] {
  return names.map((name, index) => {
    const unit = unitFor(category, index);
    const { purchasePrice, sellingPrice } = priceFor(category, index, unit);
    return {
      name,
      category,
      warehouse: defaultWarehouse(category, index),
      unit,
      purchasePrice,
      sellingPrice,
    };
  });
}

function buildBeverageCatalog(): DemoProductTemplate[] {
  const softDrinks = expandNames(
    [
      "Coca-Cola",
      "Sprite",
      "Fanta Orange",
      "Fanta Lemon",
      "Schweppes Bitter Lemon",
      "Schweppes Tonic Water",
      "Pepsi",
      "Mirinda Orange",
      "Cockta",
      "Orangina",
    ],
    ["0.25L", "0.33L", "0.5L", "1L", "1.5L"],
  );

  const waterAndJuice = [
    ...expandNames(["Jana Still Water", "Jana Sparkling Water"], ["0.33L", "0.5L", "1L", "1.5L"]),
    ...expandNames(
      ["Jamnica Mineral Water", "Jamnica Rose"],
      ["0.25L", "0.5L", "1L"],
    ),
    "Cedevita Orange 1kg",
    "Cedevita Lemon 1kg",
    "Dona Orange Juice 1L",
    "Dona Apple Juice 1L",
    "Granini Orange 1L",
    "Granini Multivitamin 1L",
    "Bravo Orange Nectar 1L",
    "Bravo Peach Nectar 1L",
    "Rio Mare Tuna Brine 160g",
  ];

  const beer = expandNames(
    [
      "Ozujsko Lager",
      "Karlovacko Lager",
      "Heineken",
      "Corona Extra",
      "Erdinger Weissbier",
      "Paulaner Weissbier",
      "Beck's",
      "Stella Artois",
    ],
    ["0.33L", "0.5L"],
  );

  const wine = [
    ...expandWithPrefix(["Grasevina White Wine"], ["0.75L", "1L"]),
    ...expandWithPrefix(["Malvasia White Wine"], ["0.75L"]),
    ...expandWithPrefix(["Plavac Mali Red Wine"], ["0.75L"]),
    "Grasevina Kutjevo 0.75L",
    "Malvasia Istrian 0.75L",
    "Plavac Mali Dingac 0.75L",
    "Merlot Teran 0.75L",
    "Chardonnay Kolar 0.75L",
    "Prosecco DOC 0.75L",
    "Rosé Dalmatia 0.75L",
    "House Red Wine 5L Bag-in-Box",
    "House White Wine 5L Bag-in-Box",
  ];

  const spirits = [
    "Maraska Cherry Liqueur 1L",
    "Pelinkovac Badel 1L",
    "Travarica 0.7L",
    "Sljivovica 0.7L",
    "Badel Gin 1L",
    "Smirnoff Vodka 1L",
    "Absolut Vodka 1L",
    "Jameson Whiskey 1L",
    "Jack Daniel's 1L",
    "Baileys 0.7L",
    "Campari 1L",
    "Aperol 1L",
    "Martini Bianco 1L",
    "Cointreau 0.7L",
    "Havana Club 3 Years 1L",
    "Bacardi White 1L",
  ];

  const hotBeverages = [
    "Lavazza Espresso Coffee Beans 1kg",
    "Illy Espresso Coffee Beans 250g",
    "Barcaffe Classic Ground Coffee 500g",
    "Nescafé Gold Instant Coffee 200g",
    "Twinings English Breakfast Tea 100 bags",
    "Twinings Earl Grey Tea 100 bags",
    "Franck Jubilarna Ground Coffee 500g",
    "Hot Chocolate Powder 1kg",
    "Chai Latte Mix 1kg",
    "Cappuccino Topping Powder 1kg",
  ];

  const names = [...softDrinks, ...waterAndJuice, ...beer, ...wine, ...spirits, ...hotBeverages];
  return buildCategoryProducts("Beverages", names);
}

function buildFoodCatalog(): DemoProductTemplate[] {
  const proteins = [
    "Fresh Atlantic Salmon Fillet",
    "Norwegian Salmon Fillet",
    "Adriatic Sea Bass Whole",
    "Adriatic Sea Bream Whole",
    "Fresh Tuna Steak",
    "Octopus Cleaned",
    "Squid Rings",
    "Scampi Peeled",
    "Mussels Fresh",
    "Chicken Breast Fillet",
    "Chicken Thigh Boneless",
    "Chicken Wings",
    "Turkey Breast",
    "Beef Striploin",
    "Beef Tenderloin",
    "Pork Loin",
    "Pork Neck",
    "Lamb Rack",
    "Veal Escalope",
    "Prosciutto Dalmatinski",
    "Pancetta Sliced",
    "Smoked Salmon Sliced",
    "Tuna Canned in Oil",
    "Anchovies in Olive Oil",
  ];

  const dairy = [
    "Fresh Milk 3.2% 1L",
    "Fresh Milk 1.5% 1L",
    "Lactose-Free Milk 1L",
    "Heavy Cream 35% 1L",
    "Cooking Cream 20% 1L",
    "Sour Cream 20%",
    "Butter Unsalted",
    "Margarine Cooking",
    "Gouda Cheese Wheel",
    "Edam Cheese Block",
    "Pag Island Cheese",
    "Trappist Cheese",
    "Mozzarella Fior di Latte",
    "Parmesan Grana Padano",
    "Feta Cheese",
    "Cottage Cheese",
    "Mascarpone",
    "Ricotta Fresh",
    "Eggs Size M",
    "Eggs Size L",
    "Egg Yolks Pasteurized 1L",
  ];

  const produce = expandWithPrefix(
    ["Fresh"],
    [
      "Tomatoes",
      "Cherry Tomatoes",
      "Cucumbers",
      "Bell Peppers Red",
      "Bell Peppers Yellow",
      "Zucchini",
      "Eggplant",
      "Potatoes",
      "Red Onions",
      "Yellow Onions",
      "Garlic",
      "Shallots",
      "Carrots",
      "Celery",
      "Leeks",
      "Spinach",
      "Arugula",
      "Iceberg Lettuce",
      "Romaine Lettuce",
      "Mixed Salad Leaves",
      "Avocado Hass",
      "Lemons",
      "Limes",
      "Oranges",
      "Apples Golden",
      "Bananas",
      "Strawberries",
      "Blueberries",
      "Raspberries",
      "Mushrooms Button",
      "Porcini Dried",
    ],
  );

  const pantry = [
    "Arborio Rice 5kg",
    "Basmati Rice 5kg",
    "Spaghetti No.5 5kg",
    "Penne Rigate 5kg",
    "Tagliatelle Fresh",
    "Lasagna Sheets",
    "All-Purpose Flour 25kg",
    "Semolina Flour 5kg",
    "Breadcrumbs Panko",
    "Sugar White 5kg",
    "Brown Sugar 1kg",
    "Sea Salt Coarse 5kg",
    "Black Pepper Ground 1kg",
    "Paprika Sweet",
    "Paprika Hot",
    "Oregano Dried",
    "Bay Leaves",
    "Vegetable Oil 5L",
    "Olive Oil Extra Virgin 5L",
    "Sunflower Oil 5L",
    "Balsamic Vinegar",
    "Red Wine Vinegar",
    "Apple Cider Vinegar",
    "Soy Sauce 1L",
    "Tomato Passata 5L",
    "Tomato Paste",
    "Chickpeas Canned",
    "White Beans Canned",
    "Green Lentils Dried",
    "Quinoa White",
    "Honey Acacia",
    "Nutella 3kg",
    "Peanut Butter Smooth",
    "Coffee Beans Arabica 1kg",
    "Coffee Beans Robusta Blend 1kg",
    "Decaf Coffee Beans 1kg",
    "Vanilla Extract",
    "Baking Powder",
    "Yeast Fresh",
    "Cornstarch",
    "Gelatin Sheets",
  ];

  const frozen = [
    "Frozen French Fries 2.5kg",
    "Frozen Potato Wedges",
    "Frozen Mixed Vegetables",
    "Frozen Green Beans",
    "Frozen Peas",
    "Frozen Spinach Portions",
    "Frozen Pizza Margherita",
    "Frozen Croissants",
    "Frozen Puff Pastry",
    "Frozen Berries Mix",
    "Frozen Vanilla Ice Cream 5L",
    "Frozen Chocolate Ice Cream 5L",
    "Frozen Lemon Sorbet 2.5L",
    "Frozen Prawns Tail-On",
    "Frozen Calamari Rings",
  ];

  const bakery = [
    "White Sandwich Bread Loaf",
    "Wholegrain Bread Loaf",
    "Ciabatta Rolls",
    "Burger Buns Sesame",
    "Hot Dog Buns",
    "Croissants Plain",
    "Pain au Chocolat",
    "Brioche Buns",
    "Pita Bread",
    "Tortilla Wraps 30cm",
  ];

  const names = [...proteins, ...dairy, ...produce, ...pantry, ...frozen, ...bakery];
  return buildCategoryProducts("Food", names);
}

function buildCleaningCatalog(): DemoProductTemplate[] {
  const detergents = expandWithPrefix(
    ["Professional"],
    [
      "Floor Cleaner Citrus",
      "Floor Cleaner Neutral",
      "Glass Cleaner",
      "Bathroom Descaler",
      "Kitchen Degreaser",
      "Dishwasher Detergent Tablets",
      "Hand Dishwashing Liquid",
      "Laundry Detergent Liquid",
      "Laundry Detergent Powder",
      "Fabric Softener",
      "Bleach Chlorine",
      "Bleach Oxygen",
      "Carpet Shampoo",
      "Stainless Steel Polish",
      "Wood Floor Polish",
      "Multi-Surface Spray",
      "Sanitizer Concentrate",
      "Disinfectant Wipes",
    ],
  );

  const equipment = [
    "Mop Head Microfiber",
    "Mop Bucket 15L",
    "Floor Squeegee",
    "Scrub Brush Heavy Duty",
    "Dustpan and Brush Set",
    "Cleaning Caddy",
    "Spray Bottles 750ml",
    "Rubber Gloves Large",
    "Rubber Gloves Medium",
    "Sponge Scourers Pack",
    "Microfiber Cloths Blue",
    "Microfiber Cloths Yellow",
    "Wet Floor Sign",
    "Trash Bags 120L",
    "Trash Bags 60L",
    "Compostable Liners 30L",
    "Paper Towels Industrial",
    "Toilet Brush Set",
    "WC Rim Blocks",
    "Urinal Screens",
    "Air Freshener Refill",
  ];

  const names = [...detergents, ...equipment];
  return buildCategoryProducts("Cleaning", names);
}

function buildHousekeepingCatalog(): DemoProductTemplate[] {
  const linens = [
    "White Towels 70x140cm",
    "White Bath Towels 70x140cm",
    "White Hand Towels 50x100cm",
    "White Face Towels 30x50cm",
    "White Bath Sheets 100x150cm",
    "White Pool Towels",
    "Grey Spa Towels",
    "White Duvet Cover King",
    "White Duvet Cover Double",
    "White Pillowcases Standard",
    "White Pillowcases King",
    "White Fitted Sheet King",
    "White Fitted Sheet Double",
    "White Flat Sheet King",
    "Mattress Protector King",
    "Mattress Protector Double",
    "White Bathrobes Size M",
    "White Bathrobes Size L",
    "White Slippers Closed Toe",
    "White Slippers Open Toe",
  ];

  const amenities = expandWithPrefix(
    ["Guest"],
    [
      "Shampoo 30ml",
      "Conditioner 30ml",
      "Shower Gel 30ml",
      "Body Lotion 30ml",
      "Soap Bar 20g",
      "Dental Kit",
      "Shaving Kit",
      "Shower Cap",
      "Vanity Kit",
      "Sewing Kit",
      "Shoe Shine Sponge",
      "Laundry Bag",
      "Slippers Bag",
    ],
  );

  const roomSupplies = [
    "Toilet Paper 3-Ply 24 rolls",
    "Facial Tissues Box 100",
    "Facial Tissues Cube",
    "Mini Bar Snack Nuts",
    "Mini Bar Chocolate Bar",
    "Coffee Capsules Decaf",
    "Coffee Capsules Espresso",
    "Tea Selection Box",
    "Sugar Sachets",
    "Sweetener Sachets",
    "Salt and Pepper Sachets",
    "Wooden Clothes Hangers",
    "Plastic Clothes Hangers",
    "Padded Hangers",
    "Trouser Press Bags",
    "Linen Spray Lavender",
    "Room Fragrance Diffuser",
    "Do Not Disturb Sign",
    "Please Make Up Room Sign",
    "Safe Instructions Card",
    "Welcome Card Holders",
    "Luggage Rack Straps",
    "Iron Board Cover",
    "Vacuum Cleaner Bags",
    "Upholstery Spot Remover",
  ];

  const names = [...linens, ...amenities, ...roomSupplies];
  return buildCategoryProducts("Housekeeping", names);
}

function buildSpaCatalog(): DemoProductTemplate[] {
  const treatments = [
    "Spa Massage Oil Neutral 1L",
    "Spa Massage Oil Lavender 1L",
    "Spa Massage Oil Almond 1L",
    "Aromatherapy Essential Oil Eucalyptus",
    "Aromatherapy Essential Oil Peppermint",
    "Aromatherapy Essential Oil Tea Tree",
    "Body Scrub Sea Salt 1kg",
    "Body Scrub Coffee 1kg",
    "Mud Wrap Detox 5kg",
    "Alginate Face Mask Powder",
    "Hyaluronic Serum Professional",
    "Vitamin C Serum Professional",
    "Retinol Night Cream 50ml",
    "Day Cream SPF30 50ml",
    "Eye Cream Anti-Age 30ml",
    "Foot Cream Peppermint 250ml",
    "Hand Cream Shea 250ml",
    "Spa Robe White Size M",
    "Spa Robe White Size L",
    "Spa Slippers Washable",
    "Spa Headbands",
    "Spa Sandals Disposable",
    "Hot Stones Set Basalt",
    "Paraffin Wax Refill",
    "Wax Heater Cartridges",
    "Spa Candle Relaxation",
    "Incense Sticks Sandalwood",
    "Relaxation Music USB",
    "Spa Menu Holders",
    "Treatment Room Sheets",
    "Face Towels Spa White",
    "Body Wrap Sheets Disposable",
    "Spa Gloves Exfoliating",
    "Nail Polish Remover Professional",
    "Cuticle Oil",
    "Manicure Buffer Blocks",
    "Pedicure File Disposable",
    "Spa Water Infusion Jars",
    "Herbal Tea Relax Blend",
    "Chamomile Tea Bulk 1kg",
  ];

  return buildCategoryProducts("Spa", treatments);
}

function buildMaintenanceCatalog(): DemoProductTemplate[] {
  const hardware = expandWithPrefix(
    ["LED"],
    ["Bulb E27 Warm White", "Bulb E27 Cool White", "Bulb GU10", "Tube T8 120cm"],
  );

  const tools = [
    "AA Batteries Pack",
    "AAA Batteries Pack",
    "9V Batteries",
    "Door Lock Cylinder Standard",
    "Door Hinge Set",
    "Furniture Felt Pads",
    "Silicone Sealant Clear",
    "Silicone Sealant White",
    "Wall Paint Touch-Up White",
    "Wood Filler",
    "Duct Tape Silver",
    "Electrical Tape Black",
    "Cable Ties Assorted",
    "Fuse Set Assorted",
    "Circuit Breaker 16A",
    "Shower Head Replacement",
    "Shower Hose Stainless",
    "Tap Aerator Set",
    "Toilet Flush Valve Kit",
    "Toilet Seat Soft Close",
    "Sink Plunger",
    "Drain Snake 5m",
    "Smoke Detector Battery",
    "Fire Extinguisher Powder 6kg",
    "First Aid Kit Refill",
    "Safety Goggles",
    "Work Gloves Leather",
    "Toolbox Basic Set",
    "Screwdriver Set",
    "Allen Key Set Metric",
    "Adjustable Wrench",
    "Pipe Wrench",
    "Hammer Claw",
    "Spirit Level 60cm",
    "Measuring Tape 5m",
  ];

  const hvac = [
    "HVAC Filter G4 592x592",
    "HVAC Filter F7 Compact",
    "Air Conditioner Remote Batteries",
    "AC Drain Pan Tablets",
    "Condensate Pump",
    "Thermostat Replacement",
    "Radiator Bleed Key",
    "Boiler Descaler Liquid",
  ];

  const names = [...hardware, ...tools, ...hvac];
  return buildCategoryProducts("Maintenance", names);
}

function buildOfficeCatalog(): DemoProductTemplate[] {
  const stationery = [
    "A4 Copy Paper 80gsm",
    "A4 Copy Paper 100gsm",
    "Ballpoint Pens Blue Box",
    "Ballpoint Pens Black Box",
    "Permanent Markers Assorted",
    "Highlighters Yellow Box",
    "Sticky Notes Assorted",
    "Paper Clips Box",
    "Binder Clips Assorted",
    "Stapler Heavy Duty",
    "Staples 24/6 Box",
    "Hole Punch 2-Hole",
    "Ring Binders A4",
    "Document Folders A4",
    "Envelopes DL Window",
    "Envelopes C4",
    "Shipping Labels A4",
    "Correction Fluid",
    "Scissors Office",
    "Tape Dispenser",
    "Packaging Tape Clear",
    "Laminating Pouches A4",
    "Whiteboard Markers",
    "Whiteboard Eraser",
    "Desk Organizer Set",
    "Visitor Badge Holders",
    "Lanyards Blank",
    "Receipt Printer Paper Rolls",
    "Guest Registration Forms",
    "Invoice Books Duplicate",
    "Business Cards Blank",
    "Name Badges Reusable",
    "Conference Room Notepads",
    "Pencil Cup Metal",
    "Rubber Bands Assorted",
  ];

  return buildCategoryProducts("Office Supplies", stationery);
}

const CATEGORY_TARGETS: Record<DemoCategory, number> = {
  Beverages: 45,
  Food: 85,
  Cleaning: 38,
  Housekeeping: 42,
  Spa: 34,
  Maintenance: 34,
  "Office Supplies": 22,
};

const TARGET_CATALOG_SIZE = 300;

const CATEGORY_BUILDERS: Record<DemoCategory, () => DemoProductTemplate[]> = {
  Beverages: buildBeverageCatalog,
  Food: buildFoodCatalog,
  Cleaning: buildCleaningCatalog,
  Housekeeping: buildHousekeepingCatalog,
  Spa: buildSpaCatalog,
  Maintenance: buildMaintenanceCatalog,
  "Office Supplies": buildOfficeCatalog,
};

function dedupeProducts(products: DemoProductTemplate[]): DemoProductTemplate[] {
  const seen = new Set<string>();
  const unique: DemoProductTemplate[] = [];
  for (const product of products) {
    if (seen.has(product.name)) continue;
    seen.add(product.name);
    unique.push(product);
  }
  return unique;
}

function expandCategoryToTarget(
  category: DemoCategory,
  products: DemoProductTemplate[],
  target: number,
): DemoProductTemplate[] {
  const unique = dedupeProducts(products);
  if (unique.length >= target) {
    return unique.slice(0, target);
  }

  const expanded = [...unique];
  const seen = new Set(unique.map((product) => product.name));
  let variantIndex = 1;

  while (expanded.length < target) {
    const source = unique[(variantIndex - 1) % unique.length]!;
    const suffix =
      variantIndex % 4 === 0
        ? "Premium"
        : variantIndex % 4 === 1
          ? "Economy"
          : variantIndex % 4 === 2
            ? "Bulk"
            : "Hotel Pack";
    const name = `${source.name} ${suffix}`;
    if (!seen.has(name)) {
      seen.add(name);
      expanded.push({
        ...source,
        name,
        category,
        warehouse: defaultWarehouse(category, expanded.length),
        purchasePrice: roundPrice(
          source.purchasePrice * (variantIndex % 3 === 0 ? 0.92 : 1.08),
        ),
        sellingPrice: roundPrice(
          source.sellingPrice * (variantIndex % 3 === 0 ? 0.95 : 1.1),
        ),
      });
    }
    variantIndex += 1;
  }

  return expanded;
}

export function buildDemoProductCatalog(): DemoProductTemplate[] {
  return buildDemoProductCatalogForOrgType("HOTEL");
}

export type DemoProfileConfig = {
  categories: DemoCategory[];
  warehouses: readonly string[];
  categoryTargets: Partial<Record<DemoCategory, number>>;
  operationsLabel: string;
};

export const DEMO_PROFILES: Record<OrganizationType, DemoProfileConfig> = {
  RESTAURANT: {
    categories: ["Food", "Beverages", "Cleaning"],
    warehouses: ["Kitchen Storage", "Bar Storage", "Dry Storage", "Cold Storage", "Pantry"],
    categoryTargets: { Food: 120, Beverages: 100, Cleaning: 80 },
    operationsLabel: "restaurant operations",
  },
  HOTEL: {
    categories: [...DEMO_CATEGORIES],
    warehouses: DEMO_WAREHOUSES,
    categoryTargets: CATEGORY_TARGETS,
    operationsLabel: "hotel operations",
  },
  CAFE: {
    categories: ["Food", "Beverages", "Cleaning"],
    warehouses: ["Kitchen Storage", "Counter Storage", "Dry Storage", "Cold Storage", "Back Room"],
    categoryTargets: { Food: 100, Beverages: 120, Cleaning: 80 },
    operationsLabel: "café operations",
  },
  BAR: {
    categories: ["Beverages", "Food", "Cleaning"],
    warehouses: ["Bar Storage", "Cellar", "Kitchen Storage", "Cold Storage", "Dry Storage"],
    categoryTargets: { Beverages: 140, Food: 80, Cleaning: 80 },
    operationsLabel: "bar operations",
  },
  WAREHOUSE: {
    categories: ["Maintenance", "Cleaning", "Food", "Office Supplies"],
    warehouses: ["Receiving", "Dispatch", "Transfer Zone", "Bulk Storage", "Cold Storage"],
    categoryTargets: { Maintenance: 100, Cleaning: 60, Food: 80, "Office Supplies": 60 },
    operationsLabel: "warehouse operations",
  },
  RETAIL: {
    categories: ["Food", "Beverages", "Office Supplies"],
    warehouses: ["Store Floor", "Backroom", "Inventory Room", "Receiving", "Display Stock"],
    categoryTargets: { Food: 120, Beverages: 90, "Office Supplies": 90 },
    operationsLabel: "retail operations",
  },
};

const TARGET_BY_PROFILE = 300;

export function getDemoProfileForOrgType(
  type: OrganizationType,
): DemoProfileConfig {
  return DEMO_PROFILES[type] ?? DEMO_PROFILES.RESTAURANT;
}

export function buildDemoProductCatalogForOrgType(
  type: OrganizationType,
): DemoProductTemplate[] {
  const profile = getDemoProfileForOrgType(type);
  const perCategory = Math.floor(TARGET_BY_PROFILE / profile.categories.length);
  const remainder = TARGET_BY_PROFILE - perCategory * profile.categories.length;

  const catalog = profile.categories.flatMap((category, index) => {
    const target =
      profile.categoryTargets[category] ??
      perCategory + (index === 0 ? remainder : 0);
    return expandCategoryToTarget(
      category,
      CATEGORY_BUILDERS[category](),
      target,
    );
  });

  if (catalog.length < TARGET_BY_PROFILE) {
    const filler = profile.categories[0]!;
    const extra = expandCategoryToTarget(
      filler,
      CATEGORY_BUILDERS[filler](),
      TARGET_BY_PROFILE - catalog.length + CATEGORY_BUILDERS[filler]().length,
    );
    catalog.push(...extra.slice(0, TARGET_BY_PROFILE - catalog.length));
  }

  return catalog.slice(0, TARGET_BY_PROFILE);
}
