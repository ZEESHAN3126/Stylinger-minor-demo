/**
 * queries.ts — TanStack Query hooks over api.ts.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "./api";

export const KEYS = {
  categories: ["categories"] as const,
  myStore: ["my-store"] as const,
  myProducts: (status: api.ProductStatus) => ["my-products", status] as const,
  myProduct: (id: string) => ["my-product", id] as const,
  catalog: (q: object) => ["catalog", q] as const,
  catalogProduct: (storeId: string, sku: string) => ["catalog-product", storeId, sku] as const,
  stores: (city: string) => ["visible-stores", city] as const,
  wardrobe: ["wardrobe"] as const,
  outfitLabels: ["outfit-labels"] as const,
  outfits: (label: string) => ["outfits", label] as const,
  orders: ["orders"] as const,
  notifications: ["notifications"] as const,
  applications: (status: string) => ["store-applications", status] as const,
};

export const useCategories = () =>
  useQuery({ queryKey: KEYS.categories, queryFn: api.listCategories, staleTime: 5 * 60_000 });

export const useMyStore = (enabled = true) =>
  useQuery({ queryKey: KEYS.myStore, queryFn: api.getMyStore, enabled });

export const useMyProducts = (status: api.ProductStatus = "ACTIVE") =>
  useQuery({ queryKey: KEYS.myProducts(status), queryFn: () => api.listMyProducts(status) });

export const useMyProduct = (id: string) =>
  useQuery({ queryKey: KEYS.myProduct(id), queryFn: () => api.getMyProduct(id), enabled: !!id });

export const useCatalog = (q: {
  query?: string;
  categoryId?: string | null;
  storeId?: string | null;
}) => useQuery({ queryKey: KEYS.catalog(q), queryFn: () => api.catalogSearch(q) });

export const useCatalogProduct = (storeId: string, sku: string) =>
  useQuery({
    queryKey: KEYS.catalogProduct(storeId, sku),
    queryFn: () => api.catalogProduct(storeId, sku),
    enabled: !!storeId && !!sku,
  });

export const useVisibleStores = (city = "") =>
  useQuery({ queryKey: KEYS.stores(city), queryFn: () => api.listVisibleStores(city) });

export const useWardrobe = () => useQuery({ queryKey: KEYS.wardrobe, queryFn: api.listWardrobe });

export const useOutfitLabels = () =>
  useQuery({ queryKey: KEYS.outfitLabels, queryFn: api.listOutfitLabels, staleTime: 5 * 60_000 });

/** FR-170: generated on every request, never cached across visits. */
export const useOutfits = (label: string | null) =>
  useQuery({
    queryKey: KEYS.outfits(label ?? ""),
    queryFn: () => api.suggestOutfits(label as string),
    enabled: !!label,
    gcTime: 0,
    staleTime: 0,
  });

export const useOrders = () => useQuery({ queryKey: KEYS.orders, queryFn: api.listOrders });

export const useNotifications = () =>
  useQuery({
    queryKey: KEYS.notifications,
    queryFn: api.listNotifications,
    refetchInterval: 60_000,
  });

export const useStoreApplications = (status: api.StoreStatus | null) =>
  useQuery({
    queryKey: KEYS.applications(status ?? "ALL"),
    queryFn: () => api.listStoreApplications(status),
  });

// ─── Mutations ───────────────────────────────────────────────────────────────

function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: readonly unknown[][]) =>
    Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: k })));
}

export function useSaveProduct() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: api.saveProduct,
    onSuccess: () => inv(["my-products"], ["my-product"], ["notifications"]),
  });
}

export function useSetSizeStock() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: (v: { sizeId: string; quantity: number; delta?: boolean }) =>
      api.setSizeStock(v.sizeId, v.quantity, v.delta),
    onSuccess: () => inv(["my-products"], ["my-product"], ["notifications"]),
  });
}

export function useArchiveProduct() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: api.archiveProduct,
    onSuccess: () => inv(["my-products"], ["my-product"]),
  });
}

export function useRegisterStore() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: api.registerStore, onSuccess: () => inv([...KEYS.myStore]) });
}

export function useUpdateStoreSettings() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: (v: { storeId: string; settings: api.StoreSettingsInput }) =>
      api.updateStoreSettings(v.storeId, v.settings),
    onSuccess: () => inv([...KEYS.myStore], ["notifications"]),
  });
}

export function useResubmitStore() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: api.resubmitStore, onSuccess: () => inv([...KEYS.myStore]) });
}

export function useAddWardrobeItem() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: api.addWardrobeItem,
    onSuccess: () => inv([...KEYS.wardrobe], ["outfits"]),
  });
}

export function useUpdateWardrobeItem() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; item: api.WardrobeItemInput }) =>
      api.updateWardrobeItem(v.id, v.item),
    onSuccess: () => inv([...KEYS.wardrobe], ["outfits"]),
  });
}

export function useRemoveWardrobeItem() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: api.removeWardrobeItem,
    onSuccess: () => inv([...KEYS.wardrobe], ["outfits"]),
  });
}

export function useMarkNotificationRead() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: api.markNotificationRead,
    onSuccess: () => inv([...KEYS.notifications]),
  });
}

export function useMarkAllNotificationsRead() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: api.markAllNotificationsRead,
    onSuccess: () => inv([...KEYS.notifications]),
  });
}

export function useReviewStore() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: (v: { storeId: string; decision: "approve" | "reject"; reason?: string }) =>
      v.decision === "approve"
        ? api.approveStore(v.storeId)
        : api.rejectStore(v.storeId, v.reason ?? ""),
    onSuccess: () => inv(["store-applications"], ["notifications"]),
  });
}
