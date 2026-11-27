import React, { useState, useMemo } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Search, Star, Clock, Filter, CheckCircle2, SlidersHorizontal, ArrowUpDown } from "lucide-react";

export default function ExpertDirectory() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || "All";

  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortBy, setSortBy] = useState("popular");
  const [maxRate, setMaxRate] = useState<number>(100);
  const [minRating, setMinRating] = useState<number>(0);

  const categories = ["All", "Tax & Finance", "Software Architecture", "Legal", "Fitness & Health", "Business & Growth", "Artificial Intelligence"];

  const { data: expertsData, isLoading } = trpc.expertisenow.listExperts.useQuery({
    category: selectedCategory === "All" ? undefined : selectedCategory,
    search: search ? search : undefined,
    status: selectedStatus === "all" ? undefined : selectedStatus,
  });

  const rawExperts = Array.isArray(expertsData) ? expertsData : expertsData?.items ?? [];

  // Client-side filtering by max rate, minimum rating, and sorting
  const experts = useMemo(() => {
    let list = [...rawExperts].filter((e: any) => e.perMinuteRate <= maxRate && e.rating >= minRating * 10);

    if (sortBy === "price-asc") {
      list.sort((a: any, b: any) => a.perMinuteRate - b.perMinuteRate);
    } else if (sortBy === "price-desc") {
      list.sort((a: any, b: any) => b.perMinuteRate - a.perMinuteRate);
    } else if (sortBy === "rating") {
      list.sort((a: any, b: any) => b.rating - a.rating);
    } else {
      // popular / reviewCount
      list.sort((a: any, b: any) => b.reviewCount - a.reviewCount);
    }

    return list;
  }, [rawExperts, maxRate, minRating, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="mb-10 text-center max-w-2xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mb-3">
              Expert Directory
            </h1>
            <p className="text-slate-600 text-sm sm:text-base">
              Browse verified domain experts, filter by rate, minimum rating, and availability, and book immediate 15-to-30-minute virtual consultations.
            </p>
          </div>

          {/* Search, Filter & Sort Bar */}
          <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-200/80 mb-6 max-w-5xl mx-auto flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search experts by skill, name, or keywords..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-11 border-slate-200 rounded-2xl bg-slate-50/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                aria-label="Filter by availability status"
                className="h-11 px-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Statuses</option>
                <option value="online">Online Now</option>
                <option value="busy">Busy</option>
              </select>

              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                aria-label="Filter by minimum rating"
                className="h-11 px-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="0">All Ratings</option>
                <option value="4.0">4.0+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.8">4.8+ Stars</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort experts by"
                className="h-11 px-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="price-asc">Rate: Low to High</option>
                <option value="price-desc">Rate: High to Low</option>
              </select>
            </div>
          </div>

          {/* Rate Filter Slider & Category Pills */}
          <div className="max-w-5xl mx-auto mb-10 flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Max Rate: ${maxRate}/min</span>
              <input
                type="range"
                min="10"
                max="200"
                step="10"
                value={maxRate}
                onChange={(e) => setMaxRate(Number(e.target.value))}
                className="w-48 accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shadow-sm ${
                    selectedCategory === cat
                      ? "bg-indigo-600 text-white shadow-indigo-500/25"
                      : "bg-slate-50 text-slate-600 border border-slate-200 hover:border-indigo-200 hover:text-indigo-600"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Expert Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 rounded-3xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : experts.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 max-w-xl mx-auto p-8 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No experts found</h3>
              <p className="text-sm text-slate-500 mb-6">Try adjusting your search query, rate slider, minimum rating, or category filter.</p>
              <Button onClick={() => { setSearch(""); setSelectedCategory("All"); setSelectedStatus("all"); setMaxRate(200); setMinRating(0); setSortBy("popular"); }} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl">
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {experts.map((expert: any) => (
                <Card key={expert.id} className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-xl transition-all overflow-hidden bg-white group flex flex-col justify-between">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="relative">
                        <Avatar className="w-16 h-16 rounded-2xl border-2 border-white shadow-md">
                          <AvatarImage src={expert.avatar || undefined} />
                          <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-lg">
                            {expert.name?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${expert.availabilityStatus === 'online' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                          {expert.category}
                        </span>
                        <div className="mt-2 text-lg font-extrabold text-slate-900">
                          ${expert.perMinuteRate} <span className="text-xs font-medium text-slate-500">/ min</span>
                        </div>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-1">
                      {expert.name}
                    </h3>
                    <p className="text-xs font-semibold text-indigo-600 mb-3 line-clamp-1">
                      {expert.title}
                    </p>
                    <p className="text-sm text-slate-600 line-clamp-3 mb-6 leading-relaxed">
                      {expert.bio}
                    </p>

                    <div className="flex items-center justify-between text-xs font-medium text-slate-500 pt-4 border-t border-slate-100 mb-6">
                      <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span>{(expert.rating / 10).toFixed(1)}</span>
                        <span className="text-slate-400 font-normal">({expert.reviewCount} reviews)</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-600">
                        <Clock className="w-3.5 h-3.5" />
                        <span>15-30 min</span>
                      </div>
                    </div>

                    <Button
                      onClick={() => setLocation(`/experts/${expert.id}`)}
                      className="w-full bg-slate-900 hover:bg-indigo-600 text-white font-semibold rounded-xl h-11 shadow-sm transition-all"
                    >
                      Book Consultation
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
