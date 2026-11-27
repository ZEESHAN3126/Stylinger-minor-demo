// Demo data for Stylinger. Brand names are generic placeholders for UI demonstration.
// No real merchants, customers, or revenue figures are represented.

export const wardrobeItems = [
  { id: "w1", name: "Emerald Wool Blazer", brand: "Your store", category: "Outerwear", color: "Emerald", worn: 12, tag: "Signature" },
  { id: "w2", name: "Cream Silk Shirt", brand: "Your store", category: "Tops", color: "Cream", worn: 24, tag: "Everyday" },
  { id: "w3", name: "Black Straight Trouser", brand: "Your store", category: "Bottoms", color: "Black", worn: 41, tag: "Workhorse" },
  { id: "w4", name: "Ivory Cashmere Knit", brand: "Your store", category: "Knitwear", color: "Ivory", worn: 8, tag: "Winter" },
  { id: "w5", name: "Charcoal Overcoat", brand: "Your store", category: "Outerwear", color: "Charcoal", worn: 6, tag: "Formal" },
  { id: "w6", name: "Sage Linen Dress", brand: "Your store", category: "Dresses", color: "Sage", worn: 3, tag: "Summer" },
  { id: "w7", name: "Leather Ankle Boot", brand: "Your store", category: "Footwear", color: "Black", worn: 33, tag: "Signature" },
  { id: "w8", name: "Ecru Trench", brand: "Your store", category: "Outerwear", color: "Ecru", worn: 5, tag: "Transitional" },
];

export const outfits = [
  { id: "o1", title: "Morning Edit", pieces: ["Emerald Wool Blazer", "Cream Silk Shirt", "Black Straight Trouser"], weather: "14° · Overcast", score: 96 },
  { id: "o2", title: "Evening Look", pieces: ["Ivory Cashmere Knit", "Leather Skirt", "Ankle Boot"], weather: "11° · Clear", score: 92 },
  { id: "o3", title: "Weekend Casual", pieces: ["Sage Linen Dress", "Ecru Trench", "White Sneaker"], weather: "18° · Sunny", score: 89 },
  { id: "o4", title: "Work Ready", pieces: ["Charcoal Overcoat", "Cream Silk Shirt", "Black Trouser"], weather: "9° · Rain", score: 94 },
];

export const nearbyStores = [
  { id: "s1", name: "Partnered Store A", area: "Bandra West", km: 0.8, rating: 4.9, tags: ["Fashion", "Curated"] },
  { id: "s2", name: "Partnered Store B", area: "Colaba", km: 2.3, rating: 4.8, tags: ["Boutique"] },
  { id: "s3", name: "Partnered Store C", area: "Lower Parel", km: 3.1, rating: 4.7, tags: ["Menswear"] },
  { id: "s4", name: "Partnered Store D", area: "Khar", km: 1.4, rating: 4.9, tags: ["Sustainable"] },
];

export const purchaseHistory = [
  { id: "p1", item: "Emerald Wool Blazer", store: "Partnered Store", date: "Sample date", amount: 18400, status: "Delivered" },
  { id: "p2", item: "Cream Silk Shirt", store: "Partnered Store", date: "Sample date", amount: 6900, status: "Delivered" },
  { id: "p3", item: "Leather Ankle Boot", store: "Partnered Store", date: "Sample date", amount: 14200, status: "Delivered" },
  { id: "p4", item: "Sage Linen Dress", store: "Partnered Store", date: "Sample date", amount: 8600, status: "Delivered" },
];

export const notifications = [
  { id: "n1", title: "New arrivals nearby", body: "A partnered store near you just updated their collection.", time: "12m", unread: true },
  { id: "n2", title: "AI picked outfits for you", body: "Based on your wardrobe — tap to preview your suggestions.", time: "1h", unread: true },
  { id: "n3", title: "Wishlist item restocked", body: "An item you saved is back in your size.", time: "3h", unread: false },
  { id: "n4", title: "Style update", body: "Your AI recommendations have been refreshed.", time: "1d", unread: false },
];

// Merchant demo data — shapes are illustrative, not real business metrics
export const inventory = [
  { id: "i1", sku: "OW-001-38", name: "Emerald Wool Blazer", category: "Outerwear", stock: 14, sold: 62, price: 18400, status: "In stock" },
  { id: "i2", sku: "TP-002-M", name: "Cream Silk Shirt", category: "Tops", stock: 3, sold: 91, price: 6900, status: "Low stock" },
  { id: "i3", sku: "BT-003-32", name: "Black Straight Trouser", category: "Bottoms", stock: 28, sold: 44, price: 7400, status: "In stock" },
  { id: "i4", sku: "KN-004-S", name: "Ivory Cashmere Knit", category: "Knitwear", stock: 0, sold: 38, price: 12800, status: "Sold out" },
  { id: "i5", sku: "OW-005-L", name: "Charcoal Overcoat", category: "Outerwear", stock: 9, sold: 21, price: 24500, status: "In stock" },
  { id: "i6", sku: "DR-006-S", name: "Sage Linen Dress", category: "Dresses", stock: 17, sold: 30, price: 8600, status: "In stock" },
];

export const merchantOrders = [
  { id: "#SL-0021", customer: "Customer A", item: "Emerald Wool Blazer", amount: 18400, status: "Fulfilled", date: "Today · 10:24" },
  { id: "#SL-0020", customer: "Customer B", item: "Cream Silk Shirt", amount: 6900, status: "Pending", date: "Today · 09:41" },
  { id: "#SL-0019", customer: "Customer C", item: "Charcoal Overcoat", amount: 24500, status: "In store", date: "Yesterday" },
  { id: "#SL-0018", customer: "Customer D", item: "Sage Linen Dress", amount: 8600, status: "Fulfilled", date: "Yesterday" },
  { id: "#SL-0017", customer: "Customer E", item: "Black Trouser", amount: 7400, status: "Refunded", date: "2 days ago" },
];

// Illustrative chart shapes — relative trends only, not real revenue data
export const salesSeries = [
  { day: "Mon", sales: 42, scans: 118 },
  { day: "Tue", sales: 58, scans: 141 },
  { day: "Wed", sales: 51, scans: 132 },
  { day: "Thu", sales: 74, scans: 189 },
  { day: "Fri", sales: 92, scans: 224 },
  { day: "Sat", sales: 118, scans: 302 },
  { day: "Sun", sales: 86, scans: 251 },
];

export const categoryMix = [
  { name: "Outerwear", value: 34 },
  { name: "Tops", value: 26 },
  { name: "Bottoms", value: 18 },
  { name: "Dresses", value: 14 },
  { name: "Footwear", value: 8 },
];

// No testimonials — section replaced with benefit cards
export const testimonials: { name: string; role: string; quote: string; avatar: string }[] = [];

export const faqs = [
  {
    q: "What exactly does Stylinger do?",
    a: "Stylinger is an AI-powered fashion platform that helps offline clothing retailers digitize their inventory, manage their store digitally, and gain insights through analytics — while giving customers a smarter way to discover and shop from partnered stores.",
  },
  {
    q: "Is this available right now?",
    a: "Stylinger is currently in private beta. The merchant dashboard — including inventory management, product catalog, and analytics — is the core of our MVP.",
  },
  {
    q: "What can merchants do on the platform today?",
    a: "Merchants can digitize their inventory, upload and manage their product catalog, view store analytics, and receive AI-generated insights about their products and customer engagement.",
  },
  {
    q: "What can customers do on the platform?",
    a: "Customers can join the early access waitlist. The customer experience — including local store discovery, personalized styling, and digital wardrobes — is being built. Early access members will be among the first notified as features roll out.",
  },
  {
    q: "How is my inventory data protected?",
    a: "Data is encrypted in transit and at rest. You own your data and can export or delete it at any time.",
  },
  {
    q: "How do I join the waitlist?",
    a: "Click 'Get early access' at the top of the page. You can sign up as a merchant or a customer and we'll keep you updated as the platform expands.",
  },
];
