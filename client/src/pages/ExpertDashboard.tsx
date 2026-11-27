import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { 
  Sparkles, 
  DollarSign, 
  Calendar, 
  Clock, 
  Video, 
  ShieldCheck, 
  CheckCircle2, 
  RefreshCw, 
  SlidersHorizontal,
  Briefcase
} from "lucide-react";
import WeeklyCalendarHeatmap from "@/components/WeeklyCalendarHeatmap";

export default function ExpertDashboard() {
  const { user, isAuthenticated, loading } = useAuth({
    redirectOnUnauthenticated: true,
    redirectPath: "/login",
  });
  const utils = trpc.useUtils();

  const { data: myExpert, isLoading: expertLoading } = trpc.expertisenow.getMyExpertProfile.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: bookingsData, isLoading: bookingsLoading } = trpc.expertisenow.getMyBookings.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const updateProfileMutation = trpc.expertisenow.updateExpertProfile.useMutation();
  const toggleCalendarMutation = trpc.expertisenow.toggleCalendarSync.useMutation();
  const connectCalendarMutation = trpc.expertisenow.connectCalendar.useMutation();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Tax & Finance");
  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState(200);
  const [perMinuteRate, setPerMinuteRate] = useState(3);
  const [availabilityStatus, setAvailabilityStatus] = useState<"online" | "busy" | "offline">("online");
  const [googleSynced, setGoogleSynced] = useState(1);
  const [outlookSynced, setOutlookSynced] = useState(0);

  useEffect(() => {
    if (myExpert) {
      setTitle(myExpert.title);
      setCategory(myExpert.category);
      setBio(myExpert.bio);
      setHourlyRate(myExpert.hourlyRate);
      setPerMinuteRate(myExpert.perMinuteRate);
      setAvailabilityStatus(myExpert.availabilityStatus);
      setGoogleSynced(myExpert.googleCalendarSynced);
      setOutlookSynced(myExpert.outlookCalendarSynced);
    }
  }, [myExpert]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfileMutation.mutateAsync({
        title,
        category,
        bio,
        hourlyRate,
        perMinuteRate,
        availabilityStatus,
        googleCalendarSynced: googleSynced,
        outlookCalendarSynced: outlookSynced,
      });
      toast.success("Expert profile and availability updated successfully!");
      utils.expertisenow.getMyExpertProfile.invalidate();
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    }
  };

  const handleToggleGoogleCalendar = async () => {
    const nextVal = googleSynced === 1 ? 0 : 1;
    setGoogleSynced(nextVal);
    try {
      await toggleCalendarMutation.mutateAsync({ provider: "google", synced: nextVal });
      toast.success(nextVal === 1 ? "Google Calendar synced successfully" : "Google Calendar disconnected");
    } catch (err) {
      toast.error("Failed to sync calendar");
    }
  };

  const bookingsList = bookingsData && !Array.isArray(bookingsData) && 'bookings' in bookingsData ? bookingsData.bookings : [];
  const totalEarnings = myExpert?.totalEarnings || 0;
  const platformCommissionTotal = bookingsList.reduce((acc: number, b: any) => acc + (b.platformCommission || 0), 0);

  if (loading && !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-10 w-10 mx-auto animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">Loading your expert console…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          {/* Header */}
          <div className="bg-gradient-to-tr from-indigo-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 mb-10 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-800/80 text-indigo-200 text-xs font-semibold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Expert Console & Earnings</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {myExpert ? `Welcome back, ${user?.name}` : "Become a Verified Expert"}
              </h1>
              <p className="text-indigo-200 text-sm mt-1">
                Monetize your specialized knowledge, set rates, and manage live consultations.
              </p>
            </div>

            {/* Earnings Stat Box */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center w-full md:w-auto min-w-[200px]">
              <div className="text-xs font-medium text-indigo-200 uppercase tracking-wider mb-1">Total Net Earnings</div>
              <div className="text-3xl font-extrabold text-white">${totalEarnings}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: Profile & Rate Editor */}
            <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                <span>Expert Profile Settings</span>
              </h2>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">Professional Title</label>
                  <Input
                    type="text"
                    placeholder="e.g. Senior Tax Accountant"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="rounded-xl border-slate-200"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    aria-label="Expert Category"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  >
                    <option value="Tax & Finance">Tax & Finance</option>
                    <option value="Software Architecture">Software Architecture</option>
                    <option value="Legal">Legal</option>
                    <option value="Fitness & Health">Fitness & Health</option>
                    <option value="Business & Growth">Business & Growth</option>
                    <option value="Artificial Intelligence">Artificial Intelligence</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">Hourly Rate ($)</label>
                    <Input
                      type="number"
                      value={hourlyRate}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setHourlyRate(val);
                        setPerMinuteRate(Math.round(val / 60));
                      }}
                      className="rounded-xl border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">Per Minute ($)</label>
                    <Input
                      type="number"
                      value={perMinuteRate}
                      onChange={(e) => setPerMinuteRate(parseInt(e.target.value) || 0)}
                      className="rounded-xl border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">Availability Status</label>
                  <select
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value as any)}
                    aria-label="Availability Status"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  >
                    <option value="online">Online (Available Now)</option>
                    <option value="busy">Busy / In Session</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">Bio & Expertise</label>
                  <textarea
                    rows={4}
                    placeholder="Describe your background and expertise..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                {/* Calendar Sync Module */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Automated Calendar Integration</label>
                  
                  {/* Google Calendar */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">Google Calendar</div>
                      <div className="text-[10px] text-slate-500">
                        {googleSynced === 1 ? "Synced with expert@gmail.com" : "Not connected"}
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={async () => {
                        const email = prompt("Enter your Google Calendar email:", "expert@gmail.com");
                        if (!email) return;
                        try {
                          await connectCalendarMutation.mutateAsync({ provider: "google", calendarEmail: email });
                          setGoogleSynced(1);
                          toast.success("Google Calendar connected & automated sync enabled!");
                        } catch (err: any) {
                          toast.error(err.message || "Failed to connect Google Calendar");
                        }
                      }}
                      className={`text-xs h-8 rounded-xl px-4 ${googleSynced === 1 ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'}`}
                    >
                      {googleSynced === 1 ? "Connected ✓" : "Connect Google"}
                    </Button>
                  </div>

                  {/* Outlook Calendar */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">Outlook Calendar</div>
                      <div className="text-[10px] text-slate-500">
                        {outlookSynced === 1 ? "Synced with expert@outlook.com" : "Not connected"}
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={async () => {
                        const email = prompt("Enter your Outlook Calendar email:", "expert@outlook.com");
                        if (!email) return;
                        try {
                          await connectCalendarMutation.mutateAsync({ provider: "outlook", calendarEmail: email });
                          setOutlookSynced(1);
                          toast.success("Outlook Calendar connected & automated sync enabled!");
                        } catch (err: any) {
                          toast.error(err.message || "Failed to connect Outlook Calendar");
                        }
                      }}
                      className={`text-xs h-8 rounded-xl px-4 ${outlookSynced === 1 ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'}`}
                    >
                      {outlookSynced === 1 ? "Connected ✓" : "Connect Outlook"}
                    </Button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-11 shadow-lg shadow-indigo-500/25 mt-4"
                >
                  Save Expert Profile
                </Button>
              </form>
            </div>

            {/* Right: Upcoming Consultations & Weekly Heatmap */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-indigo-600" />
                  <span>Upcoming Expert Sessions ({bookingsList.length})</span>
                </h2>

                {bookingsList.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm">
                    No consultation sessions booked yet. Make sure your availability status is set to 'Online'.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookingsList.map((booking: any) => (
                      <div key={booking.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-bold text-slate-900">Client: {booking.clientName}</span>
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                              Paid (${booking.amountTotal})
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mb-2">
                            {new Date(booking.startTime).toLocaleString()} • {booking.durationMinutes} mins
                          </p>
                          <div className="text-xs font-semibold text-indigo-600">
                            Your Earnings (85%): ${booking.expertEarnings} (15% platform fee auto-deducted)
                          </div>
                        </div>

                        <Button
                          onClick={() => window.location.href = `/room/${booking.roomName}`}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl h-10 px-5 shadow-sm gap-2 w-full sm:w-auto"
                        >
                          <Video className="w-4 h-4" />
                          <span>Join Video Room</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Weekly Availability Heatmap */}
              <WeeklyCalendarHeatmap />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
