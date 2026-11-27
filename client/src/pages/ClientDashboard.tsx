import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Calendar, Clock, Video, Star, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function ClientDashboard() {
  const { user, isAuthenticated, loading } = useAuth({
    redirectOnUnauthenticated: true,
    redirectPath: "/login",
  });
  const [, setLocation] = useLocation();

  const { data, isLoading } = trpc.expertisenow.getMyBookings.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const bookingsList = data && !Array.isArray(data) && 'bookings' in data ? data.bookings : [];

  if (loading && !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-10 w-10 mx-auto animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          {/* Welcome Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-10 bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm">
            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-1 block">Client Dashboard</span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Welcome back, {user?.name || "Client"}</h1>
              <p className="text-slate-500 text-sm mt-1">Manage your upcoming micro-consulting sessions and review past expert advice.</p>
            </div>
            <Button
              onClick={() => setLocation("/experts")}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl h-11 px-6 shadow-lg shadow-indigo-500/25"
            >
              Book New Expert
            </Button>
          </div>

          {/* Bookings List */}
          <div className="space-y-6">
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <span>Your Consultation History & Bookings</span>
            </h2>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-32 rounded-2xl bg-slate-200 animate-pulse" />
                ))}
              </div>
            ) : bookingsList.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">No bookings yet</h3>
                <p className="text-sm text-slate-500 mb-6">Explore our expert directory and book your first 15 or 30-minute session.</p>
                <Button onClick={() => setLocation("/experts")} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl">
                  Explore Experts
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {bookingsList.map((booking: any) => (
                  <Card key={booking.id} className="rounded-3xl border-slate-200/80 bg-white shadow-sm overflow-hidden p-6 hover:shadow-md transition-all">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                      <div className="flex items-center gap-4">
                        <Avatar className="w-14 h-14 rounded-2xl border border-slate-200">
                          <AvatarImage src={booking.expertAvatar || undefined} />
                          <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold">
                            {booking.expertName?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-base font-bold text-slate-900">{booking.expertTitle}</h3>
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold">
                              Paid & Confirmed
                            </Badge>
                          </div>
                          <p className="text-xs font-medium text-slate-500 mb-2">
                            Advisor: {booking.expertName} • {booking.expertCategory}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-slate-600">
                            <span className="flex items-center gap-1 font-medium">
                              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                              {new Date(booking.startTime).toLocaleString()}
                            </span>
                            <span className="flex items-center gap-1 font-medium">
                              <Clock className="w-3.5 h-3.5 text-indigo-600" />
                              {booking.durationMinutes} minutes
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 w-full md:w-auto justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                        <div className="text-right hidden sm:block">
                          <div className="text-xs text-slate-400">Total Paid</div>
                          <div className="text-base font-extrabold text-slate-900">${booking.amountTotal}</div>
                        </div>
                        <Button
                          onClick={() => setLocation(`/room/${booking.roomName}`)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl h-11 px-6 shadow-sm gap-2"
                        >
                          <Video className="w-4 h-4" />
                          <span>Join Video Room</span>
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
