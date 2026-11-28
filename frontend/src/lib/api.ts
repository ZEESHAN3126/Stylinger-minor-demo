/**
 * api.ts — typed access to the Stylinger Supabase schema (migrations 009–024).
 *
 * Every call runs with the signed-in user's JWT, so RLS and the RPC role checks apply.
 * Writes that need validation go through RPCs (merchant_save_product, register_store, …);
 * the database is the source of truth for every rule (FR-112, FR-169, FR-168 …).
 */
import { supabase } from "./supabase";

/**
 * URL of a FastAPI endpoint. Empty/unset VITE_API_BASE_URL = same origin (production on Vercel,
 * where /api/* is routed to the backend service); a full origin only for local development.
 */
export function apiUrl(path: string): string {
  const base = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "")
    .trim()
    .replace(/\/$/, "");
  return `${base}${path}`;
}

// ─── Types (mirror the database) ─────────────────────────────────────────────

export type Role = "customer" | "merchant" | "admin";
export type StoreStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type ProductStatus = "ACTIVE" | "ARCHIVED";
export type Availability = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
export type OrderStatus = "PLACED" | "CONFIRMED" | "DISPATCHED" | "DELIVERED" | "CANCELLED";
export type NotificationType =
  "ACCOUNT_EVENT" | "LOW_STOCK" | "ORDER_STATUS" | "STORE_REGISTRATION" | "SYSTEM_MESSAGE";

export interface Category {
  id: string;
  name: string;
}

export interface Store {
  id: string;
  merchant_user_id: string;
  name: string;
  address: string | null;
  area: string;
  city: string | null;
  description: string | null;
  business_phone: string | null;
  opening_hours: string | null;
  tags: string[];
  low_stock_threshold: number;
  verification_status: StoreStatus;
  submitted_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  logo_url: string | null;
}

export interface ProductSize {
  id: string;
  product_id: string;
  size_value: string;
  stock_quantity: number;
  variant_price: number | null;
}

export interface MerchantProduct {
  id: string;
  store_id: string;
  sku: string;
  name: string;
  description: string | null;
  color: string | null;
  image_ref: string | null;
  price: number;
  category_id: string;
  status: ProductStatus;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  categories: { name: string } | null;
  product_sizes: ProductSize[];
}

export interface SizeInput {
  size_value: string;
  stock_quantity: number;
  variant_price: number | null;
}

export interface SaveProductInput {
  id?: string | null;
  sku: string;
  name: string;
  category_id: string;
  price: number;
  description?: string | null;
  color?: string | null;
  image_ref?: string | null;
  sizes: SizeInput[];
}

export interface CatalogSize {
  size_id: string;
  size_value: string;
  effective_price: number;
  availability: Availability;
}

export interface CatalogProduct {
  product_id: string;
  store_id: string;
  store_name: string;
  sku: string;
  name: string;
  description: string | null;
  category_id: string;
  category: string;
  color: string | null;
  image_ref: string | null;
  base_price: number;
  min_price: number | null;
  max_price: number | null;
  sizes: CatalogSize[];
}

export interface VisibleStore {
  store_id: string;
  name: string;
  address: string | null;
  area: string;
  city: string | null;
  description: string | null;
  phone: string | null;
  opening_hours: string | null;
  tags: string[];
  latitude: number | null;
  longitude: number | null;
  logo_url: string | null;
}

export type QrResult =
  | { result: "product"; store_id: string; sku: string }
  | { result: "store"; store_id: string }
  | { result: "not_recognized" | "store_not_available" | "product_not_available" };

export interface WardrobeItem {
  id: string;
  wardrobe_id: string;
  custom_item_name: string;
  category: string;
  color: string | null;
  size: string | null;
  image_url: string | null;
  created_at: string;
}

export interface WardrobeItemInput {
  custom_item_name: string;
  category: string;
  color?: string | null;
  size?: string | null;
  image_url?: string | null;
}

export interface OutfitSuggestion {
  rule_name: string;
  label: string;
  match_score: number;
  items: {
    slot: string;
    item_id: string;
    name: string;
    category: string;
    color: string | null;
    size: string | null;
    image_url: string | null;
  }[];
}

export interface OrderLine {
  id: string;
  product_name: string | null;
  sku: string | null;
  size: string | null;
  unit_price: number | null;
  quantity: number;
}

export interface Order {
  id: string;
  invoice_number: string;
  created_at: string;
  grand_total: number;
  srs_status: OrderStatus;
  customer_id: string;
  store_id: string;
  order_items: OrderLine[];
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface StoreApplication {
  store_id: string;
  store_name: string;
  address: string | null;
  area: string;
  city: string | null;
  description: string | null;
  phone: string | null;
  opening_hours: string | null;
  tags: string[];
  verification_status: StoreStatus;
  submitted_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  merchant_user_id: string;
  merchant_name: string | null;
  merchant_email: string;
}

// ─── Labels used across the UI (SRS wording) ─────────────────────────────────

export const STORE_STATUS_LABEL: Record<StoreStatus, string> = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
};
export const AVAILABILITY_LABEL: Record<Availability, string> = {
  IN_STOCK: "In stock",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
};
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
export const NOTIFICATION_TYPE_LABEL: Record<NotificationType, string> = {
  ACCOUNT_EVENT: "Account event",
  LOW_STOCK: "Low stock",
  ORDER_STATUS: "Order status",
  STORE_REGISTRATION: "Store registration",
  SYSTEM_MESSAGE: "System message",
};

/** ₹ with two decimals (FR-048, BR-005). */
export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined) return "Not available";
  return (
    "₹" +
    Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

/** Same rule as the database: ≤ threshold is low, 0 is out (FR-047, FR-117). */
export function availabilityOf(stock: number, threshold: number): Availability {
  if (stock <= 0) return "OUT_OF_STOCK";
  if (stock <= threshold) return "LOW_STOCK";
  return "IN_STOCK";
}

// ─── Errors ──────────────────────────────────────────────────────────────────

/** Error safe to show to the user. Validation errors name the field (UI-005); others are generic (NFR-030). */
export class ApiError extends Error {
  code: string | undefined;
  field: string | undefined;
  constructor(message: string, code?: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

const VALIDATION_CODES = new Set(["22023", "23505", "23514", "22P02", "P0002"]);

export function toApiError(err: unknown): ApiError {
  const e = err as { code?: string; message?: string } | null;
  const code = e?.code;
  const message = e?.message ?? "";
  if (code === "42501") return new ApiError("You are not permitted to do this.", code);
  if (code && VALIDATION_CODES.has(code) && message) {
    const m = /^([a-z_]+):\s*(.+)$/.exec(message);
    if (m) {
      const field = m[1];
      const label = field.replace(/_/g, " ");
      return new ApiError(
        `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${m[2]}`,
        code,
        field,
      );
    }
    return new ApiError(message, code);
  }
  return new ApiError("Something went wrong. Please try again.", code);
}

async function run<T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw toApiError(error);
  return data as T;
}

// ─── Reference data ──────────────────────────────────────────────────────────

export const listCategories = () =>
  run<Category[]>(supabase.from("categories").select("id, name").order("name"));

// ─── Store (merchant) ────────────────────────────────────────────────────────

export const getMyStore = () =>
  run<Store | null>(supabase.from("stores").select("*").maybeSingle());

export interface RegisterStoreInput {
  name: string;
  address: string;
  area: string;
  city: string;
  description?: string | null;
  phone?: string | null;
  opening_hours?: string | null;
  tags?: string[];
  low_stock_threshold?: number;
}

export const registerStore = (s: RegisterStoreInput) =>
  run<string>(
    supabase.rpc("register_store", {
      p_name: s.name,
      p_address: s.address,
      p_area: s.area,
      p_city: s.city,
      p_description: s.description ?? null,
      p_phone: s.phone ?? null,
      p_opening_hours: s.opening_hours ?? null,
      p_tags: s.tags ?? [],
      p_low_stock_threshold: s.low_stock_threshold ?? 5,
    }),
  );

export type StoreSettingsInput = Pick<
  Store,
  | "name"
  | "address"
  | "area"
  | "city"
  | "description"
  | "business_phone"
  | "opening_hours"
  | "tags"
  | "low_stock_threshold"
> & {
  logo_url?: string | null;
};

/** FR-143/144. A change of name/address/area/city on a Verified store sends it back to Pending (FR-164). */
export const updateStoreSettings = (storeId: string, s: StoreSettingsInput) =>
  run<Store>(supabase.from("stores").update(s).eq("id", storeId).select("*").single());

export const resubmitStore = () => run<null>(supabase.rpc("resubmit_store"));

// ─── Products (merchant) ─────────────────────────────────────────────────────

const PRODUCT_SELECT =
  "id, store_id, sku, name, description, color, image_ref, price, category_id, status, archived_at, created_at, updated_at, categories(name), product_sizes(id, product_id, size_value, stock_quantity, variant_price)";

export const listMyProducts = (status: ProductStatus = "ACTIVE") =>
  run<MerchantProduct[]>(
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", status)
      .order("created_at", { ascending: false }),
  );

export const getMyProduct = (id: string) =>
  run<MerchantProduct | null>(
    supabase.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle(),
  );

export const saveProduct = (p: SaveProductInput) =>
  run<string>(
    supabase.rpc("merchant_save_product", {
      p_product_id: p.id ?? null,
      p_sku: p.sku,
      p_name: p.name,
      p_category_id: p.category_id,
      p_price: p.price,
      p_sizes: p.sizes,
      p_description: p.description ?? null,
      p_color: p.color ?? null,
      p_image_ref: p.image_ref ?? null,
    }),
  );

export const setSizeStock = (sizeId: string, quantity: number, delta = false) =>
  run<number>(
    supabase.rpc("merchant_update_size_stock", {
      p_size_id: sizeId,
      p_quantity: quantity,
      p_delta: delta,
    }),
  );

export const archiveProduct = (id: string) =>
  run<null>(supabase.rpc("merchant_archive_product", { p_product_id: id }));

/** Public URL of an object in a public bucket (product-images, store-logos). */
export function publicImageUrl(
  bucket: "product-images" | "store-logos",
  path: string | null,
): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

const IMAGE_TYPES = ["image/jpeg", "image/png"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** SRS 3.3.3: JPEG/PNG up to 2 MB. The bucket enforces the same limits server-side. */
export function validateImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Image: only JPEG or PNG files are allowed.";
  if (file.size > MAX_IMAGE_BYTES) return "Image: the file must be 2 MB or smaller.";
  return null;
}

/** Upload to product-images/{store_id}/{product_id}/{uuid}.{ext}; returns the object path. */
export async function uploadProductImage(
  storeId: string,
  productId: string,
  file: File,
): Promise<string> {
  const problem = validateImage(file);
  if (problem) throw new ApiError(problem, "22023", "image");
  const ext = file.type === "image/png" ? "png" : "jpg";
  const path = `${storeId}/${productId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type });
  if (error) throw new ApiError("Image could not be uploaded. Use a JPEG or PNG up to 2 MB.");
  return path;
}

/** Upload to store-logos/{store_id}/{uuid}.{ext}; returns the object path. */
export async function uploadStoreLogo(storeId: string, file: File): Promise<string> {
  const problem = validateImage(file);
  if (problem) throw new ApiError(problem, "22023", "logo");
  const ext = file.type === "image/png" ? "png" : "jpg";
  const path = `${storeId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("store-logos")
    .upload(path, file, { contentType: file.type });
  if (error) throw new ApiError("Logo could not be uploaded. Use a JPEG or PNG up to 2 MB.");
  return path;
}

// ─── Catalog / stores / QR (customer) ────────────────────────────────────────

export const catalogSearch = (q: {
  query?: string;
  categoryId?: string | null;
  storeId?: string | null;
  limit?: number;
  offset?: number;
}) =>
  run<CatalogProduct[]>(
    supabase.rpc("catalog_search", {
      p_query: q.query?.trim() || null,
      p_category_id: q.categoryId ?? null,
      p_store_id: q.storeId ?? null,
      p_limit: q.limit ?? 24,
      p_offset: q.offset ?? 0,
    }),
  );

export const catalogProduct = (storeId: string, sku: string) =>
  run<CatalogProduct | null>(supabase.rpc("catalog_product", { p_store_id: storeId, p_sku: sku }));

export const listVisibleStores = (city?: string) =>
  run<VisibleStore[]>(supabase.rpc("list_visible_stores", { p_city: city?.trim() || null }));

export const resolveQr = (code: string) =>
  run<QrResult>(supabase.rpc("resolve_qr", { p_code: code }));

// ─── Wardrobe and outfits (customer) ─────────────────────────────────────────

export const listWardrobe = () =>
  run<WardrobeItem[]>(
    supabase
      .from("wardrobe_items")
      .select("id, wardrobe_id, custom_item_name, category, color, size, image_url, created_at")
      .order("created_at", { ascending: false }),
  );

export async function addWardrobeItem(item: WardrobeItemInput): Promise<WardrobeItem> {
  const wardrobeId = await run<string>(supabase.rpc("my_wardrobe_id"));
  return run<WardrobeItem>(
    supabase
      .from("wardrobe_items")
      .insert({ ...item, wardrobe_id: wardrobeId })
      .select("*")
      .single(),
  );
}

export const updateWardrobeItem = (id: string, item: WardrobeItemInput) =>
  run<WardrobeItem>(supabase.from("wardrobe_items").update(item).eq("id", id).select("*").single());

export const removeWardrobeItem = (id: string) =>
  run<null>(supabase.from("wardrobe_items").delete().eq("id", id));

/** Upload to wardrobe-images/{user_id}/{uuid}.{ext} (private); returns the object path. */
export async function uploadWardrobeImage(userId: string, file: File): Promise<string> {
  const problem = validateImage(file);
  if (problem) throw new ApiError(problem, "22023", "image");
  const ext = file.type === "image/png" ? "png" : "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("wardrobe-images")
    .upload(path, file, { contentType: file.type });
  if (error) throw new ApiError("Image could not be uploaded. Use a JPEG or PNG up to 2 MB.");
  return path;
}

/** Signed URL (1 h) for a private wardrobe image. */
export async function wardrobeImageUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from("wardrobe-images").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

export const listOutfitLabels = () => run<string[]>(supabase.rpc("outfit_labels"));

export const suggestOutfits = (label: string) =>
  run<OutfitSuggestion[]>(supabase.rpc("suggest_outfits", { p_label: label }));

// ─── Orders (read-only) ──────────────────────────────────────────────────────

export const listOrders = () =>
  run<Order[]>(
    supabase
      .from("orders")
      .select(
        "id, invoice_number, created_at, grand_total, srs_status, customer_id, store_id, order_items(id, product_name, sku, size, unit_price, quantity)",
      )
      .order("created_at", { ascending: false }),
  );

// ─── Notifications ───────────────────────────────────────────────────────────

export const listNotifications = () =>
  run<AppNotification[]>(
    supabase
      .from("notifications")
      .select("id, type, title, body, is_read, created_at")
      .order("created_at", { ascending: false }),
  );

export const markNotificationRead = (id: string) =>
  run<null>(supabase.from("notifications").update({ is_read: true }).eq("id", id));

export const markAllNotificationsRead = () =>
  run<null>(supabase.from("notifications").update({ is_read: true }).eq("is_read", false));

// ─── Administrator ───────────────────────────────────────────────────────────

export const listStoreApplications = (status: StoreStatus | null = null) =>
  run<StoreApplication[]>(supabase.rpc("admin_list_store_applications", { p_status: status }));

export const approveStore = (storeId: string) =>
  run<null>(supabase.rpc("approve_store", { p_store_id: storeId }));

export const rejectStore = (storeId: string, reason: string) =>
  run<null>(supabase.rpc("reject_store", { p_store_id: storeId, p_reason: reason }));

export const completePasswordChange = () => run<null>(supabase.rpc("complete_password_change"));

// ─── Profile ─────────────────────────────────────────────────────────────────

export const updateMyNames = (userId: string, firstName: string, lastName: string) =>
  run<null>(
    supabase
      .from("profiles")
      .update({ first_name: firstName, last_name: lastName })
      .eq("id", userId),
  );

// ─── Password policy (FR-004) ────────────────────────────────────────────────

/** Returns the first rule the password breaks, or null. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 8) return "Password: must be at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Password: must contain an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password: must contain a lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password: must contain a digit.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Password: must contain a special character.";
  if (email && password.toLowerCase() === email.trim().toLowerCase())
    return "Password: must not be the same as your e-mail address.";
  return null;
}
