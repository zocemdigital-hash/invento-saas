/**
 * Curated restaurant demo dataset — realistic names for Invento onboarding.
 */

export const RESTAURANT_SUPPLIERS = [
  "Coca-Cola HBC",
  "Jamnica",
  "Metro",
  "Dukat",
  "Vindija",
  "Podravka",
  "Gavrilović",
  "Atlantic",
  "Local Market",
  "Fresh Fruits Ltd",
  "Adriatic Fish",
  "Gastro Trade",
  "Food Service",
  "Horeca Supply",
  "Premium Drinks",
] as const;

export const RESTAURANT_WAREHOUSES = [
  "Main Warehouse",
  "Kitchen Storage",
  "Bar Storage",
] as const;

export const RESTAURANT_CATEGORIES = [
  "Beverages",
  "Food",
  "Cleaning",
  "Packaging",
  "Frozen",
  "Dairy",
  "Meat",
  "Vegetables",
  "Desserts",
  "Office",
] as const;

export type RestaurantCategory = (typeof RESTAURANT_CATEGORIES)[number];
export type RestaurantWarehouse = (typeof RESTAURANT_WAREHOUSES)[number];

export const RESTAURANT_CATEGORY_CODES: Record<RestaurantCategory, string> = {
  Beverages: "BEV",
  Food: "FOOD",
  Cleaning: "CLN",
  Packaging: "PKG",
  Frozen: "FRZ",
  Dairy: "DRY",
  Meat: "MET",
  Vegetables: "VEG",
  Desserts: "DES",
  Office: "OFF",
};

export type RestaurantProductTemplate = {
  name: string;
  category: RestaurantCategory;
  warehouse: RestaurantWarehouse;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  minimumStock: number;
  currentStock: number;
};

const BEVERAGES: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Coca-Cola 0.5L", unit: "bottle", purchasePrice: 0.85, sellingPrice: 2.5, minimumStock: 48, currentStock: 120 },
  { name: "Pepsi 0.5L", unit: "bottle", purchasePrice: 0.83, sellingPrice: 2.5, minimumStock: 36, currentStock: 96 },
  { name: "Coca-Cola 1.5L", unit: "bottle", purchasePrice: 1.45, sellingPrice: 3.8, minimumStock: 24, currentStock: 60 },
  { name: "Sprite 0.5L", unit: "bottle", purchasePrice: 0.82, sellingPrice: 2.5, minimumStock: 36, currentStock: 84 },
  { name: "Fanta Orange 0.5L", unit: "bottle", purchasePrice: 0.8, sellingPrice: 2.4, minimumStock: 36, currentStock: 72 },
  { name: "Jamnica Mineral Water 0.5L", unit: "bottle", purchasePrice: 0.55, sellingPrice: 1.8, minimumStock: 60, currentStock: 144 },
  { name: "Jamnica Mineral Water 1L", unit: "bottle", purchasePrice: 0.75, sellingPrice: 2.2, minimumStock: 48, currentStock: 96 },
  { name: "Ozujsko Lager 0.5L", unit: "bottle", purchasePrice: 0.95, sellingPrice: 3.0, minimumStock: 48, currentStock: 108 },
  { name: "Karlovacko Lager 0.5L", unit: "bottle", purchasePrice: 0.92, sellingPrice: 2.9, minimumStock: 48, currentStock: 96 },
  { name: "Grasevina White Wine 0.75L", unit: "bottle", purchasePrice: 4.5, sellingPrice: 12.0, minimumStock: 12, currentStock: 36 },
  { name: "Plavac Mali 0.75L", unit: "bottle", purchasePrice: 6.2, sellingPrice: 16.0, minimumStock: 12, currentStock: 24 },
  { name: "Espresso Coffee Beans 1kg", unit: "kg", purchasePrice: 14.5, sellingPrice: 28.0, minimumStock: 5, currentStock: 12 },
  { name: "Green Tea Bags 100pcs", unit: "box", purchasePrice: 3.2, sellingPrice: 7.5, minimumStock: 8, currentStock: 20 },
];

const FOOD: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Arborio Rice 5kg", unit: "bag", purchasePrice: 12.5, sellingPrice: 22.0, minimumStock: 4, currentStock: 10 },
  { name: "Spaghetti Pasta 5kg", unit: "bag", purchasePrice: 8.9, sellingPrice: 15.0, minimumStock: 5, currentStock: 14 },
  { name: "Penne Pasta 5kg", unit: "bag", purchasePrice: 8.5, sellingPrice: 14.5, minimumStock: 5, currentStock: 12 },
  { name: "Extra Virgin Olive Oil 5L", unit: "L", purchasePrice: 28.0, sellingPrice: 45.0, minimumStock: 3, currentStock: 8 },
  { name: "Sunflower Oil 5L", unit: "L", purchasePrice: 9.5, sellingPrice: 16.0, minimumStock: 4, currentStock: 10 },
  { name: "All-Purpose Flour 25kg", unit: "bag", purchasePrice: 18.0, sellingPrice: 28.0, minimumStock: 2, currentStock: 6 },
  { name: "Granulated Sugar 5kg", unit: "bag", purchasePrice: 5.8, sellingPrice: 10.0, minimumStock: 4, currentStock: 12 },
  { name: "Sea Salt 1kg", unit: "kg", purchasePrice: 1.2, sellingPrice: 2.5, minimumStock: 10, currentStock: 24 },
  { name: "Black Pepper Ground 500g", unit: "pcs", purchasePrice: 4.5, sellingPrice: 8.0, minimumStock: 6, currentStock: 15 },
  { name: "Tomato Passata 1L", unit: "L", purchasePrice: 1.8, sellingPrice: 3.5, minimumStock: 12, currentStock: 36 },
  { name: "Chicken Stock 1L", unit: "L", purchasePrice: 2.1, sellingPrice: 4.0, minimumStock: 10, currentStock: 30 },
  { name: "Balsamic Vinegar 500ml", unit: "bottle", purchasePrice: 3.8, sellingPrice: 7.5, minimumStock: 6, currentStock: 18 },
];

const CLEANING: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Dish Soap Professional 5L", unit: "L", purchasePrice: 8.5, sellingPrice: 14.0, minimumStock: 4, currentStock: 10 },
  { name: "Hand Sanitizer 5L", unit: "L", purchasePrice: 12.0, sellingPrice: 20.0, minimumStock: 3, currentStock: 8 },
  { name: "Floor Cleaner 5L", unit: "L", purchasePrice: 7.2, sellingPrice: 12.0, minimumStock: 4, currentStock: 9 },
  { name: "Glass Cleaner 1L", unit: "L", purchasePrice: 2.8, sellingPrice: 5.5, minimumStock: 6, currentStock: 15 },
  { name: "Degreaser Kitchen 5L", unit: "L", purchasePrice: 9.8, sellingPrice: 16.0, minimumStock: 3, currentStock: 7 },
  { name: "Paper Towels 12 rolls", unit: "pack", purchasePrice: 14.5, sellingPrice: 24.0, minimumStock: 5, currentStock: 12 },
  { name: "Napkins White 2000pcs", unit: "box", purchasePrice: 18.0, sellingPrice: 30.0, minimumStock: 4, currentStock: 10 },
  { name: "Trash Bags 120L 25pcs", unit: "roll", purchasePrice: 6.5, sellingPrice: 11.0, minimumStock: 6, currentStock: 14 },
  { name: "Sponge Scrubbers 10pcs", unit: "pack", purchasePrice: 3.5, sellingPrice: 6.5, minimumStock: 8, currentStock: 20 },
  { name: "Stainless Steel Polish 500ml", unit: "bottle", purchasePrice: 4.2, sellingPrice: 7.5, minimumStock: 4, currentStock: 10 },
  { name: "Bleach 2L", unit: "L", purchasePrice: 2.5, sellingPrice: 4.5, minimumStock: 6, currentStock: 12 },
  { name: "Microfiber Cloths 10pcs", unit: "pack", purchasePrice: 8.0, sellingPrice: 14.0, minimumStock: 5, currentStock: 11 },
];

const PACKAGING: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Takeaway Box 750ml 50pcs", unit: "pack", purchasePrice: 12.0, sellingPrice: 20.0, minimumStock: 5, currentStock: 15 },
  { name: "Takeaway Box 1000ml 50pcs", unit: "pack", purchasePrice: 14.5, sellingPrice: 24.0, minimumStock: 5, currentStock: 12 },
  { name: "Aluminium Foil Roll 300m", unit: "roll", purchasePrice: 9.5, sellingPrice: 16.0, minimumStock: 4, currentStock: 10 },
  { name: "Cling Film 300m", unit: "roll", purchasePrice: 5.5, sellingPrice: 9.5, minimumStock: 6, currentStock: 14 },
  { name: "Paper Cups 200ml 100pcs", unit: "pack", purchasePrice: 4.8, sellingPrice: 8.5, minimumStock: 8, currentStock: 24 },
  { name: "Paper Cups 300ml 100pcs", unit: "pack", purchasePrice: 5.5, sellingPrice: 9.5, minimumStock: 8, currentStock: 20 },
  { name: "Plastic Cutlery Set 100pcs", unit: "pack", purchasePrice: 3.2, sellingPrice: 6.0, minimumStock: 10, currentStock: 30 },
  { name: "Paper Bags Kraft 250pcs", unit: "pack", purchasePrice: 11.0, sellingPrice: 18.0, minimumStock: 4, currentStock: 10 },
  { name: "Sauce Containers 50ml 100pcs", unit: "pack", purchasePrice: 6.8, sellingPrice: 11.5, minimumStock: 6, currentStock: 16 },
  { name: "Pizza Box 32cm 50pcs", unit: "pack", purchasePrice: 16.0, sellingPrice: 28.0, minimumStock: 3, currentStock: 8 },
  { name: "Salad Bowl 500ml 50pcs", unit: "pack", purchasePrice: 10.5, sellingPrice: 18.0, minimumStock: 4, currentStock: 11 },
  { name: "Lids for Cups 100pcs", unit: "pack", purchasePrice: 3.5, sellingPrice: 6.0, minimumStock: 8, currentStock: 22 },
];

const FROZEN: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Frozen French Fries 2.5kg", unit: "bag", purchasePrice: 4.5, sellingPrice: 8.0, minimumStock: 10, currentStock: 28 },
  { name: "Frozen Mixed Vegetables 2.5kg", unit: "bag", purchasePrice: 3.8, sellingPrice: 7.0, minimumStock: 8, currentStock: 20 },
  { name: "Frozen Pizza Dough 20pcs", unit: "box", purchasePrice: 12.0, sellingPrice: 22.0, minimumStock: 4, currentStock: 10 },
  { name: "Frozen Shrimp 1kg", unit: "kg", purchasePrice: 14.5, sellingPrice: 28.0, minimumStock: 5, currentStock: 12 },
  { name: "Frozen Salmon Fillet 1kg", unit: "kg", purchasePrice: 18.0, sellingPrice: 35.0, minimumStock: 4, currentStock: 9 },
  { name: "Frozen Berries Mix 1kg", unit: "kg", purchasePrice: 6.5, sellingPrice: 12.0, minimumStock: 6, currentStock: 15 },
  { name: "Frozen Croissants 24pcs", unit: "box", purchasePrice: 8.5, sellingPrice: 16.0, minimumStock: 5, currentStock: 12 },
  { name: "Frozen Ice Cream Vanilla 5L", unit: "L", purchasePrice: 12.0, sellingPrice: 24.0, minimumStock: 3, currentStock: 8 },
  { name: "Frozen Chicken Nuggets 2kg", unit: "bag", purchasePrice: 7.5, sellingPrice: 14.0, minimumStock: 6, currentStock: 14 },
  { name: "Frozen Spinach 1kg", unit: "kg", purchasePrice: 2.2, sellingPrice: 4.5, minimumStock: 8, currentStock: 18 },
  { name: "Frozen Calamari Rings 1kg", unit: "kg", purchasePrice: 11.0, sellingPrice: 22.0, minimumStock: 4, currentStock: 10 },
  { name: "Frozen Bread Rolls 48pcs", unit: "box", purchasePrice: 9.0, sellingPrice: 17.0, minimumStock: 5, currentStock: 11 },
];

const DAIRY: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Fresh Milk 3.5% 1L", unit: "L", purchasePrice: 1.1, sellingPrice: 2.0, minimumStock: 24, currentStock: 60 },
  { name: "Butter Unsalted 500g", unit: "pcs", purchasePrice: 3.8, sellingPrice: 6.5, minimumStock: 12, currentStock: 30 },
  { name: "Cream 35% 1L", unit: "L", purchasePrice: 3.2, sellingPrice: 5.5, minimumStock: 10, currentStock: 24 },
  { name: "Sour Cream 20% 500g", unit: "pcs", purchasePrice: 1.8, sellingPrice: 3.2, minimumStock: 12, currentStock: 28 },
  { name: "Gouda Cheese 1kg", unit: "kg", purchasePrice: 8.5, sellingPrice: 15.0, minimumStock: 5, currentStock: 12 },
  { name: "Parmesan Grated 1kg", unit: "kg", purchasePrice: 12.0, sellingPrice: 22.0, minimumStock: 4, currentStock: 9 },
  { name: "Mozzarella 1kg", unit: "kg", purchasePrice: 7.2, sellingPrice: 13.0, minimumStock: 6, currentStock: 15 },
  { name: "Eggs Size L 30pcs", unit: "box", purchasePrice: 5.5, sellingPrice: 9.5, minimumStock: 8, currentStock: 20 },
  { name: "Yogurt Natural 1kg", unit: "pcs", purchasePrice: 2.5, sellingPrice: 4.5, minimumStock: 8, currentStock: 18 },
  { name: "Feta Cheese 1kg", unit: "kg", purchasePrice: 9.8, sellingPrice: 17.0, minimumStock: 5, currentStock: 11 },
  { name: "Whipping Cream 1L", unit: "L", purchasePrice: 3.5, sellingPrice: 6.0, minimumStock: 8, currentStock: 16 },
  { name: "Cottage Cheese 500g", unit: "pcs", purchasePrice: 2.2, sellingPrice: 4.0, minimumStock: 10, currentStock: 22 },
];

const MEAT: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Chicken Breast Boneless 1kg", unit: "kg", purchasePrice: 7.5, sellingPrice: 14.0, minimumStock: 10, currentStock: 25 },
  { name: "Chicken Thighs 1kg", unit: "kg", purchasePrice: 5.8, sellingPrice: 11.0, minimumStock: 10, currentStock: 22 },
  { name: "Beef Striploin 1kg", unit: "kg", purchasePrice: 18.0, sellingPrice: 32.0, minimumStock: 5, currentStock: 12 },
  { name: "Beef Mince 1kg", unit: "kg", purchasePrice: 8.5, sellingPrice: 16.0, minimumStock: 8, currentStock: 18 },
  { name: "Pork Loin 1kg", unit: "kg", purchasePrice: 7.2, sellingPrice: 13.5, minimumStock: 6, currentStock: 14 },
  { name: "Pork Ribs 1kg", unit: "kg", purchasePrice: 6.5, sellingPrice: 12.0, minimumStock: 6, currentStock: 13 },
  { name: "Lamb Leg 1kg", unit: "kg", purchasePrice: 14.0, sellingPrice: 26.0, minimumStock: 4, currentStock: 8 },
  { name: "Turkey Breast 1kg", unit: "kg", purchasePrice: 9.5, sellingPrice: 18.0, minimumStock: 5, currentStock: 10 },
  { name: "Bacon Smoked 1kg", unit: "kg", purchasePrice: 8.0, sellingPrice: 15.0, minimumStock: 6, currentStock: 15 },
  { name: "Prosciutto Sliced 500g", unit: "pcs", purchasePrice: 12.0, sellingPrice: 22.0, minimumStock: 4, currentStock: 9 },
  { name: "Salami Kulen 1kg", unit: "kg", purchasePrice: 11.5, sellingPrice: 21.0, minimumStock: 4, currentStock: 8 },
  { name: "Sea Bass Fillet 1kg", unit: "kg", purchasePrice: 16.0, sellingPrice: 30.0, minimumStock: 4, currentStock: 9 },
];

const VEGETABLES: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Tomatoes 1kg", unit: "kg", purchasePrice: 1.8, sellingPrice: 3.5, minimumStock: 10, currentStock: 28 },
  { name: "Onions Yellow 1kg", unit: "kg", purchasePrice: 0.9, sellingPrice: 1.8, minimumStock: 15, currentStock: 40 },
  { name: "Potatoes 1kg", unit: "kg", purchasePrice: 0.75, sellingPrice: 1.5, minimumStock: 20, currentStock: 50 },
  { name: "Carrots 1kg", unit: "kg", purchasePrice: 0.85, sellingPrice: 1.6, minimumStock: 12, currentStock: 30 },
  { name: "Bell Peppers Mixed 1kg", unit: "kg", purchasePrice: 2.5, sellingPrice: 4.5, minimumStock: 8, currentStock: 20 },
  { name: "Lettuce Iceberg 1pcs", unit: "pcs", purchasePrice: 1.2, sellingPrice: 2.5, minimumStock: 12, currentStock: 30 },
  { name: "Cucumber 1kg", unit: "kg", purchasePrice: 1.5, sellingPrice: 2.8, minimumStock: 10, currentStock: 24 },
  { name: "Garlic 1kg", unit: "kg", purchasePrice: 4.5, sellingPrice: 8.0, minimumStock: 5, currentStock: 12 },
  { name: "Mushrooms White 1kg", unit: "kg", purchasePrice: 3.8, sellingPrice: 7.0, minimumStock: 6, currentStock: 15 },
  { name: "Zucchini 1kg", unit: "kg", purchasePrice: 1.6, sellingPrice: 3.0, minimumStock: 8, currentStock: 18 },
  { name: "Fresh Basil 100g", unit: "pack", purchasePrice: 1.5, sellingPrice: 3.0, minimumStock: 10, currentStock: 25 },
  { name: "Fresh Parsley 250g", unit: "pack", purchasePrice: 1.2, sellingPrice: 2.5, minimumStock: 10, currentStock: 22 },
];

const DESSERTS: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Chocolate Mousse Mix 1kg", unit: "kg", purchasePrice: 8.5, sellingPrice: 16.0, minimumStock: 4, currentStock: 10 },
  { name: "Vanilla Pudding Mix 1kg", unit: "kg", purchasePrice: 5.5, sellingPrice: 10.0, minimumStock: 5, currentStock: 12 },
  { name: "Whipped Cream Spray 500g", unit: "pcs", purchasePrice: 3.5, sellingPrice: 6.5, minimumStock: 6, currentStock: 14 },
  { name: "Strawberry Topping 1kg", unit: "kg", purchasePrice: 4.8, sellingPrice: 9.0, minimumStock: 5, currentStock: 11 },
  { name: "Chocolate Sauce 1kg", unit: "kg", purchasePrice: 5.2, sellingPrice: 9.5, minimumStock: 5, currentStock: 12 },
  { name: "Caramel Sauce 1kg", unit: "kg", purchasePrice: 5.0, sellingPrice: 9.0, minimumStock: 5, currentStock: 10 },
  { name: "Tiramisu Mix 500g", unit: "pcs", purchasePrice: 6.5, sellingPrice: 12.0, minimumStock: 4, currentStock: 9 },
  { name: "Pancake Mix 2kg", unit: "bag", purchasePrice: 7.0, sellingPrice: 13.0, minimumStock: 4, currentStock: 10 },
  { name: "Brownie Mix 1kg", unit: "kg", purchasePrice: 6.8, sellingPrice: 12.5, minimumStock: 4, currentStock: 8 },
  { name: "Fresh Cream Cakes Base 24pcs", unit: "box", purchasePrice: 14.0, sellingPrice: 26.0, minimumStock: 3, currentStock: 7 },
  { name: "Lemon Curd 1kg", unit: "kg", purchasePrice: 7.5, sellingPrice: 14.0, minimumStock: 4, currentStock: 9 },
  { name: "Marzipan 1kg", unit: "kg", purchasePrice: 9.0, sellingPrice: 17.0, minimumStock: 3, currentStock: 7 },
];

const OFFICE: Omit<RestaurantProductTemplate, "category" | "warehouse">[] = [
  { name: "Printer Paper A4 500 sheets", unit: "pack", purchasePrice: 4.5, sellingPrice: 7.5, minimumStock: 5, currentStock: 12 },
  { name: "Ballpoint Pens 50pcs", unit: "box", purchasePrice: 8.0, sellingPrice: 14.0, minimumStock: 3, currentStock: 8 },
  { name: "Order Pads 10pcs", unit: "pack", purchasePrice: 6.5, sellingPrice: 11.0, minimumStock: 4, currentStock: 10 },
  { name: "Receipt Rolls 57mm 10pcs", unit: "box", purchasePrice: 12.0, sellingPrice: 20.0, minimumStock: 3, currentStock: 8 },
  { name: "Stapler Heavy Duty", unit: "pcs", purchasePrice: 9.5, sellingPrice: 16.0, minimumStock: 2, currentStock: 5 },
  { name: "Sticky Notes 12 pads", unit: "pack", purchasePrice: 5.5, sellingPrice: 9.5, minimumStock: 4, currentStock: 10 },
  { name: "File Folders 50pcs", unit: "pack", purchasePrice: 7.0, sellingPrice: 12.0, minimumStock: 3, currentStock: 7 },
  { name: "Whiteboard Markers 4pcs", unit: "pack", purchasePrice: 4.2, sellingPrice: 7.5, minimumStock: 4, currentStock: 9 },
  { name: "Guest Comment Cards 100pcs", unit: "pack", purchasePrice: 8.5, sellingPrice: 14.5, minimumStock: 3, currentStock: 6 },
  { name: "Menu Covers A4 20pcs", unit: "pack", purchasePrice: 22.0, sellingPrice: 38.0, minimumStock: 2, currentStock: 5 },
  { name: "Label Stickers 500pcs", unit: "roll", purchasePrice: 5.0, sellingPrice: 8.5, minimumStock: 4, currentStock: 10 },
  { name: "First Aid Kit Restaurant", unit: "pcs", purchasePrice: 18.0, sellingPrice: 30.0, minimumStock: 2, currentStock: 4 },
];

function withCategoryWarehouse(
  items: Omit<RestaurantProductTemplate, "category" | "warehouse">[],
  category: RestaurantCategory,
  warehouse: RestaurantWarehouse,
): RestaurantProductTemplate[] {
  return items.map((item) => ({ ...item, category, warehouse }));
}

export function buildRestaurantProductCatalog(): RestaurantProductTemplate[] {
  return [
    ...withCategoryWarehouse(BEVERAGES, "Beverages", "Bar Storage"),
    ...withCategoryWarehouse(FOOD, "Food", "Kitchen Storage"),
    ...withCategoryWarehouse(CLEANING, "Cleaning", "Main Warehouse"),
    ...withCategoryWarehouse(PACKAGING, "Packaging", "Main Warehouse"),
    ...withCategoryWarehouse(FROZEN, "Frozen", "Kitchen Storage"),
    ...withCategoryWarehouse(DAIRY, "Dairy", "Kitchen Storage"),
    ...withCategoryWarehouse(MEAT, "Meat", "Kitchen Storage"),
    ...withCategoryWarehouse(VEGETABLES, "Vegetables", "Kitchen Storage"),
    ...withCategoryWarehouse(DESSERTS, "Desserts", "Kitchen Storage"),
    ...withCategoryWarehouse(OFFICE, "Office", "Main Warehouse"),
  ];
}

export const RESTAURANT_DEMO_TARGETS = {
  products: 120,
  suppliers: 15,
  warehouses: 3,
  purchaseOrders: 25,
  goodsReceipts: 40,
  goodsIssues: 60,
  stockTransfers: 20,
  stockCounts: 6,
  adjustments: 15,
  lowStockProducts: 10,
  outOfStockProducts: 3,
  auditLogDays: 90,
  bulkAuditTarget: 400,
} as const;
