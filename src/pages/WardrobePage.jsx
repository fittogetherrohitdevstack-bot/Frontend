import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { wardrobeApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { getLocalDateString } from "../utils/date";
import { WardrobeDashboardView } from "../components/wardrobe/WardrobeDashboardView";
import { WardrobeClosetView } from "../components/wardrobe/WardrobeClosetView";
import { DailyWearTrackerView } from "../components/wardrobe/DailyWearTrackerView";
import { LaundryDashboardView } from "../components/wardrobe/LaundryDashboardView";
import { OutfitPlannerView } from "../components/wardrobe/OutfitPlannerView";
import { WardrobeAnalyticsView } from "../components/wardrobe/WardrobeAnalyticsView";
import { ClothingFormSheet } from "../components/wardrobe/ClothingFormSheet";
import { ClothingDetailsSheet } from "../components/wardrobe/ClothingDetailsSheet";
import { WardrobeAiSheet } from "../components/wardrobe/WardrobeAiSheet";
import {
  Shirt,
  LayoutGrid,
  Layers,
  CheckCircle2,
  WashingMachine,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../motion/Haptics";
import { toast } from "sonner";

const WARDROBE_TABS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "closet", label: "Closet", icon: Layers },
  { id: "wear", label: "Wear", icon: CheckCircle2 },
  { id: "laundry", label: "Laundry", icon: WashingMachine },
  { id: "outfits", label: "Outfits", icon: Sparkles },
  { id: "stats", label: "Stats", icon: TrendingUp },
];

export const WardrobePage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");

  const todayStr = useMemo(
    () => getLocalDateString(new Date(), user?.timezone || "Asia/Kolkata"),
    [user?.timezone]
  );

  const [activeTab, setActiveTab] = useState(
    WARDROBE_TABS.some((t) => t.id === urlTab) ? urlTab : "overview"
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [isAiOpen, setIsAiOpen] = useState(false);

  useEffect(() => {
    if (urlTab && WARDROBE_TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const switchTab = (tabId) => {
    haptics.selection();
    setActiveTab(tabId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", tabId);
        return next;
      },
      { replace: true }
    );
  };

  const { data: dashboardData, isLoading: isDashLoading } = useQuery({
    queryKey: ["wardrobe-dashboard"],
    queryFn: async () => {
      const res = await wardrobeApi.getDashboard();
      return res.data?.data;
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["wardrobe-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-items"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-items-selector"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-item-detail"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-wear-date"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-wear-history"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-laundry"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-laundry-history"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-outfits"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-analytics"] });
  };

  const saveItemMutation = useMutation({
    mutationFn: ({ formData, id }) =>
      id ? wardrobeApi.updateItem(id, formData) : wardrobeApi.createItem(formData),
    onSuccess: (res, { id }) => {
      haptics.goal();
      toast.success(res.data?.message || (id ? "Item updated!" : "Added to wardrobe!"));
      setIsFormOpen(false);
      setEditingItem(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed saving clothing item."),
  });

  const deleteItemMutation = useMutation({
    mutationFn: (id) => wardrobeApi.deleteItem(id),
    onSuccess: (res) => {
      toast.info(res.data?.message || "Item deleted.");
      setSelectedItemId(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed deleting item."),
  });

  const archiveMutation = useMutation({
    mutationFn: (item) =>
      wardrobeApi.updateItem(item._id, { isArchived: !item.isArchived }),
    onSuccess: (_, item) => {
      toast.info(item.isArchived ? "Item restored from archive." : "Item archived.");
      setSelectedItemId(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Could not update archive status."),
  });

  const wearTodayMutation = useMutation({
    mutationFn: (item) =>
      wardrobeApi.logWear({
        date: todayStr,
        clothingItemIds: [item._id],
      }),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Logged worn today!");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Could not log wear."),
  });

  const laundryStatusMutation = useMutation({
    mutationFn: ({ itemId, status }) => wardrobeApi.updateLaundryStatus(itemId, { status }),
    onSuccess: (res) => {
      haptics.tick();
      toast.success(res.data?.message || "Laundry status updated.");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed updating status."),
  });

  const openAddSheet = () => {
    setEditingItem(null);
    setIsFormOpen(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto space-y-4 sm:space-y-5 pb-24 sm:pb-12"
    >
      {/* Header + Mobile-First Full-Width Segmented Tabs */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-lime-400 flex items-center justify-center shrink-0 shadow-sm">
            <Shirt className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
              Wardrobe &amp; Laundry
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-snug">
              Closet inventory, daily wear tracking, laundry cycles &amp; clean outfits
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 bg-white border border-slate-200/90 rounded-2xl p-1 gap-1 shadow-xs w-full">
          {WARDROBE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`min-h-[42px] px-1.5 rounded-xl text-[11px] sm:text-xs flex items-center justify-center gap-1 transition-all cursor-pointer min-w-0 ${
                  isActive
                    ? "bg-slate-900 text-white shadow-xs font-black"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-semibold"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
        >
          {activeTab === "overview" && (
            <WardrobeDashboardView
              data={dashboardData}
              isLoading={isDashLoading}
              onAddClothing={openAddSheet}
              onGoToTab={switchTab}
              onOpenItem={(id) => setSelectedItemId(id)}
              onAdvanceLaundry={(itemId, status) =>
                laundryStatusMutation.mutate({ itemId, status })
              }
              onOpenAi={() => setIsAiOpen(true)}
            />
          )}

          {activeTab === "closet" && (
            <WardrobeClosetView
              onAddClothing={openAddSheet}
              onOpenItem={(id) => setSelectedItemId(id)}
            />
          )}

          {activeTab === "wear" && (
            <DailyWearTrackerView todayStr={todayStr} onChanged={invalidateAll} />
          )}

          {activeTab === "laundry" && (
            <LaundryDashboardView
              onChanged={invalidateAll}
              onOpenItem={(id) => setSelectedItemId(id)}
            />
          )}

          {activeTab === "outfits" && (
            <OutfitPlannerView
              todayStr={todayStr}
              onChanged={invalidateAll}
              onOpenAi={() => setIsAiOpen(true)}
            />
          )}

          {activeTab === "stats" && (
            <WardrobeAnalyticsView onOpenItem={(id) => setSelectedItemId(id)} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modals / Sheets */}
      <ClothingFormSheet
        open={isFormOpen}
        onOpenChange={(val) => {
          setIsFormOpen(val);
          if (!val) setEditingItem(null);
        }}
        editingItem={editingItem}
        isSaving={saveItemMutation.isPending}
        onSubmit={(formData, id) => saveItemMutation.mutate({ formData, id })}
      />

      <ClothingDetailsSheet
        itemId={selectedItemId}
        open={Boolean(selectedItemId)}
        onOpenChange={(val) => {
          if (!val) setSelectedItemId(null);
        }}
        isMutating={
          deleteItemMutation.isPending ||
          archiveMutation.isPending ||
          wearTodayMutation.isPending ||
          laundryStatusMutation.isPending
        }
        onEdit={(item) => {
          setSelectedItemId(null);
          setEditingItem(item);
          setIsFormOpen(true);
        }}
        onDelete={(id) => deleteItemMutation.mutate(id)}
        onToggleArchive={(item) => archiveMutation.mutate(item)}
        onWearToday={(item) => wearTodayMutation.mutate(item)}
        onChangeLaundryStatus={(itemId, status) =>
          laundryStatusMutation.mutate({ itemId, status })
        }
      />

      <WardrobeAiSheet
        open={isAiOpen}
        onOpenChange={setIsAiOpen}
        onOutfitSaved={invalidateAll}
      />
    </motion.div>
  );
};

export default WardrobePage;
