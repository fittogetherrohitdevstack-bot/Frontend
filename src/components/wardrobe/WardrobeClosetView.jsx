import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { wardrobeApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ClothingCard } from "./ClothingCard";
import { USAGE_TYPES, LAUNDRY_STATUSES, SEASONS } from "./wardrobeConstants";
import { Search, Plus, SlidersHorizontal, X, ChevronLeft, ChevronRight, Shirt } from "lucide-react";

export const WardrobeClosetView = ({ onAddClothing, onOpenItem }) => {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [color, setColor] = useState("All");
  const [usageType, setUsageType] = useState("All");
  const [season, setSeason] = useState("All");
  const [laundryStatus, setLaundryStatus] = useState("All");
  const [sort, setSort] = useState("newest");
  const [showArchived, setShowArchived] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      "wardrobe-items",
      {
        search: debouncedSearch,
        category,
        color,
        usageType,
        season,
        laundryStatus,
        sort,
        archived: showArchived,
        page,
      },
    ],
    queryFn: async () => {
      const params = {
        page,
        limit: 24,
        sort,
        archived: showArchived ? "true" : "false",
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (category !== "All") params.category = category;
      if (color !== "All") params.color = color;
      if (usageType !== "All") params.usageType = usageType;
      if (season !== "All") params.season = season;
      if (laundryStatus !== "All") params.laundryStatus = laundryStatus;
      const res = await wardrobeApi.listItems(params);
      return res.data?.data;
    },
    keepPreviousData: true,
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };
  const facetCategories = data?.facets?.categories || [];
  const facetColors = data?.facets?.colors || [];

  const activeFiltersCount = [
    category !== "All",
    color !== "All",
    usageType !== "All",
    season !== "All",
    laundryStatus !== "All",
    showArchived,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("All");
    setColor("All");
    setUsageType("All");
    setSeason("All");
    setLaundryStatus("All");
    setShowArchived(false);
    setSort("newest");
    setPage(1);
  };

  return (
    <div className="space-y-3.5">
      {/* Search & Action Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, brand, color..."
            className="w-full h-11 pl-10 pr-8 rounded-2xl bg-white border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 shadow-xs"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchInput("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={showFilters || activeFiltersCount > 0 ? "secondary" : "outline"}
            onClick={() => setShowFilters((v) => !v)}
            className="min-h-[44px] text-xs font-bold bg-white shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
            Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={onAddClothing}
            className="min-h-[44px] text-xs font-black flex-1 sm:flex-none shrink-0"
          >
            <Plus className="w-4 h-4 mr-1 stroke-[2.5]" /> Add Item
          </Button>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="All">All Categories</option>
              {facetCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setPage(1);
              }}
              className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="All">All Colors</option>
              {facetColors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by usage"
              value={usageType}
              onChange={(e) => {
                setUsageType(e.target.value);
                setPage(1);
              }}
              className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="All">All Usage</option>
              {USAGE_TYPES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={laundryStatus}
              onChange={(e) => {
                setLaundryStatus(e.target.value);
                setPage(1);
              }}
              className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="All">All Status</option>
              {LAUNDRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort items"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 col-span-2 sm:col-span-1"
            >
              <option value="newest">Sort: Newest</option>
              <option value="most_worn">Sort: Most Worn</option>
              <option value="least_worn">Sort: Least Worn</option>
              <option value="last_worn">Sort: Recently Worn</option>
              <option value="name">Sort: A–Z</option>
              <option value="price_desc">Sort: Highest Price</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {SEASONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSeason((prev) => (prev === s ? "All" : s));
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                    season === s
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {s}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setShowArchived((v) => !v);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                  showArchived
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                {showArchived ? "Showing Archived" : "Show Archived"}
              </button>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Reset all
            </button>
          </div>
        </GlassCard>
      )}

      {/* Quick Status Strip */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-xs font-bold text-slate-500">
          {pagination.total} item{pagination.total === 1 ? "" : "s"}
          {showArchived ? " (archived)" : ""}
        </span>
        {activeFiltersCount > 0 && !showFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Loading / Error / Empty / Responsive Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-56 rounded-3xl" />
          ))}
        </div>
      ) : isError ? (
        <GlassCard className="p-6 rounded-3xl text-center space-y-2 border-rose-200 bg-rose-50/50">
          <p className="text-xs font-bold text-rose-700">Could not load your wardrobe items.</p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </GlassCard>
      ) : items.length === 0 ? (
        <GlassCard className="p-8 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-3">
          <Shirt className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-black text-slate-900">No matching clothes found</h3>
          <p className="text-xs text-slate-500">
            {activeFiltersCount > 0 || debouncedSearch
              ? "Try clearing your search or filters."
              : "Start adding your clothes with photos to build your digital closet."}
          </p>
          <div className="flex justify-center gap-2">
            {(activeFiltersCount > 0 || debouncedSearch) && (
              <Button size="sm" variant="outline" onClick={resetFilters}>
                Clear Filters
              </Button>
            )}
            <Button size="sm" variant="primary" onClick={onAddClothing}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Item
            </Button>
          </div>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {items.map((item) => (
              <ClothingCard
                key={item._id}
                item={item}
                onClick={(it) => onOpenItem(it._id)}
              />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[40px]"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </Button>
              <span className="text-xs font-bold text-slate-600 tabular-nums">
                Page {pagination.page} / {pagination.pages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-[40px]"
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default WardrobeClosetView;
