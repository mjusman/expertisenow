import React, { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { 
  Video, 
  Search, 
  Star, 
  ShieldCheck, 
  Clock, 
  Zap, 
  ArrowRight, 
  Calendar, 
  CheckCircle2,
  Briefcase,
  Code,
  Scale,
  Activity,
  Sparkles
} from "lucide-react";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = React.useState("");

  // Seed demo experts on first load if none exist
  const seedMutation = trpc.expertisenow.seedExperts.useMutation();
  useEffect(() => {
    seedMutation.mutate();
  }, []);

  const { data: expertsData } = trpc.expertisenow.listExperts.useQuery();
  const experts = Array.isArray(expertsData) ? expertsData : expertsData?.items ?? [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setLocation(`/experts?search=${encodeURIComponent(searchTerm)}`);
  };

  const categories = [
    { name: "Tax & Finance", icon: Briefcase, count: "42 Experts", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    { name: "Software Architecture", icon: Code, count: "58 Experts", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
    { name: "Legal", icon: Scale, count: "35 Experts", color: "bg-violet-50 text-violet-700 border-violet-200" },
    { name: "Fitness & Health", icon: Activity, count: "29 Experts", color: "bg-amber-50 text-amber-700 border-amber-200" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-white to-slate-50 text-slate-900 selection:bg-indigo-600 selection:text-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-indigo-300/20 via-violet-300/20 to-pink-300/10 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="container mx-auto px-4 relative z-10 text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold mb-8 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Instant 15-to-30-Minute Expert Micro-Consulting</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15] mb-6">
            Get Instant Advice From <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 bg-clip-text text-transparent">Top Domain Experts</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            Skip lengthy booking friction. Connect immediately via secure WebRTC video with verified tax accountants, software architects, legal advisors, and fitness coaches.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto bg-white p-2 rounded-2xl shadow-2xl shadow-indigo-500/10 border border-slate-200/80 flex items-center gap-2 mb-12">
            <div className="flex-1 flex items-center gap-3 px-4">
              <Search className="w-5 h-5 text-slate-400" />
              <Input
                type="text"
                placeholder="Search by topic, e.g., 'IRS tax audit', 'Kubernetes', 'SaaS term sheet'..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="border-0 focus-visible:ring-0 shadow-none text-slate-800 placeholder:text-slate-400 text-base h-12 px-0 bg-transparent"
              />
            </div>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-8 h-12 shadow-lg shadow-indigo-500/25 transition-all">
              Find Expert
            </Button>
          </form>

          {/* Quick Categories */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <div 
                  key={idx}
                  onClick={() => setLocation(`/experts?category=${encodeURIComponent(cat.name)}`)}
                  className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group text-left flex items-center gap-3.5"
                >
                  <div className={`w-10 h-10 rounded-xl ${cat.color} flex items-center justify-center shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{cat.name}</h3>
                    <p className="text-[11px] text-slate-500 font-medium">{cat.count}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Experts Section */}
      <section className="py-20 bg-slate-100/60 border-y border-slate-200/60">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2 block">Top Rated Advisors</span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Featured Experts Available Now</h2>
            </div>
            <Button variant="ghost" onClick={() => setLocation("/experts")} className="text-indigo-600 hover:text-indigo-700 font-semibold mt-4 sm:mt-0 p-0 hover:bg-transparent">
              View all experts <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {experts.slice(0, 6).map((expert) => (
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
                      <span>15-30 min sessions</span>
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
        </div>
      </section>

      {/* Value Proposition Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2 block">Why ExpertiseNow</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-4">Designed for Speed and High-Signal Advice</h2>
            <p className="text-slate-600">Traditional consulting is bogged down by retainers and scheduling back-and-forth. We make expert access instantaneous.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-200/80 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-500/25">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Instant 15-30 Min Sessions</h3>
              <p className="text-sm text-slate-600 leading-relaxed">Book precise bite-sized slots that fit your exact question without lengthy commitments.</p>
            </div>

            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-200/80 text-center">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center mx-auto mb-6 shadow-lg shadow-violet-500/25">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Secure Stripe Payments</h3>
              <p className="text-sm text-slate-600 leading-relaxed">Built-in secure checkout with automatic platform commission handling and fast expert payouts.</p>
            </div>

            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-200/80 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/25">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Calendar Sync & WebRTC</h3>
              <p className="text-sm text-slate-600 leading-relaxed">Seamless Google Calendar & Outlook sync paired with high-definition in-browser WebRTC video.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Banner */}
      <section className="py-20 bg-gradient-to-tr from-indigo-900 via-indigo-950 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.25),transparent_50%)] pointer-events-none" />
        <div className="container mx-auto px-4 text-center relative z-10 max-w-3xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">Ready to Solve Your Toughest Challenge?</h2>
          <p className="text-indigo-200 text-lg mb-8 max-w-xl mx-auto">Join hundreds of founders, developers, and professionals consulting top experts today.</p>
          <Button
            onClick={() => setLocation("/experts")}
            className="bg-white hover:bg-indigo-50 text-indigo-950 font-bold rounded-xl px-8 h-14 shadow-2xl transition-all text-base"
          >
            Explore Expert Directory
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
