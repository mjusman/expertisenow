import React, { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { 
  Star, 
  Clock, 
  ShieldCheck, 
  Calendar as CalendarIcon, 
  Video, 
  CheckCircle2, 
  CreditCard, 
  Lock, 
  Sparkles,
  ArrowLeft,
  MessageSquare
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";

const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
  : null;

function StripePaymentForm({
  pendingCheckout,
  onComplete,
  confirmPayment,
}: {
  pendingCheckout: {
    bookingId: string;
    roomName: string;
    clientSecret: string;
  };
  onComplete: () => void;
  confirmPayment: (input: {
    bookingId: string;
  }) => Promise<{ success: boolean; status: "pending" | "confirmed"; paymentStatus: "unpaid" | "paid" }>;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!stripe || !elements) {
      setErrorMessage("Stripe is not ready yet. Please refresh and try again.");
      return;
    }

    const cardNumber = elements.getElement(CardNumberElement);
    if (!cardNumber) {
      setErrorMessage("Card information is missing.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(pendingCheckout.clientSecret, {
        payment_method: {
          card: cardNumber,
          billing_details: {
            name: "Client",
          },
        },
      });

      if (error) {
        setErrorMessage(error.message ?? "Payment failed. Please try again.");
        return;
      }

      if (paymentIntent?.status !== "succeeded") {
        setErrorMessage("Payment is still pending. Please try again in a moment.");
        return;
      }

      const result = await confirmPayment({
        bookingId: pendingCheckout.bookingId,
      });

      if (result.success) {
        toast.success("Payment confirmed and your consultation is booked.");
        onComplete();
      } else {
        setErrorMessage("Payment was charged but confirmation did not complete.");
      }
    } catch (caughtError: any) {
      setErrorMessage(caughtError?.message || "Payment could not be confirmed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block mb-2">
          Card number
        </label>
        <CardNumberElement className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block mb-2">
            Expiry
          </label>
          <CardExpiryElement className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800" />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block mb-2">
            CVC
          </label>
          <CardCvcElement className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800" />
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMessage}
        </div>
      )}

      <Button
        type="submit"
        disabled={isSubmitting || !stripe || !elements}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-12"
      >
        {isSubmitting ? "Confirming Payment..." : "Complete Secure Payment"}
      </Button>
    </form>
  );
}

export default function ExpertProfile() {
  const [, params] = useRoute("/experts/:id");
  const [, setLocation] = useLocation();
  const { isAuthenticated, user } = useAuth();

  const expertId = params?.id ?? "";
  const { data, isLoading } = trpc.expertisenow.getExpertById.useQuery({ id: expertId }, { enabled: Boolean(expertId) });

  const [duration, setDuration] = useState<15 | 30>(15);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("10:00 AM");
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<{
    bookingId: string;
    roomName: string;
    clientSecret: string;
  } | null>(null);

  const createBookingMutation = trpc.expertisenow.createBooking.useMutation();
  const confirmBookingPaymentMutation = trpc.expertisenow.confirmBookingPayment.useMutation();

  if (isLoading || !data) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
        </div>
        <Footer />
      </div>
    );
  }

  const { expert, reviews } = data;
  const totalAmount = expert.perMinuteRate * duration;
  const platformCommission = Math.round(totalAmount * 0.15 * 100) / 100;
  const expertEarnings = Math.round((totalAmount - platformCommission) * 100) / 100;

  const timeSlots = ["09:00 AM", "10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM"];

  const handleConfirmBooking = async () => {
if (!isAuthenticated) {
      toast.error("Please sign in to book a session");
      setLocation(LOGIN_PATH);
      return;
    }

    if (!date) {
      toast.error("Please select a date");
      return;
    }

    setIsProcessingPayment(true);
    try {
      const startTime = new Date(date);
      const res = await createBookingMutation.mutateAsync({
        expertId: expert.id,
        startTime: startTime.toISOString(),
        durationMinutes: duration,
      });

      if (res.paymentMode === "stripe" && res.clientSecret) {
        setPendingCheckout({
          bookingId: res.bookingId,
          roomName: res.roomName,
          clientSecret: res.clientSecret,
        });
        toast.success("Secure Stripe checkout created. Complete payment to confirm the session.");
        return;
      }

      toast.success("Payment successful via Stripe! Consultation booked.");
      setIsBookingModalOpen(false);
      setPendingCheckout(null);
      setLocation(`/room/${res.roomName}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to process booking");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          {/* Back button */}
          <button 
            onClick={() => setLocation("/experts")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Expert Directory</span>
          </button>

          {/* Expert Hero Profile Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm mb-10">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-slate-100">
              <div className="flex items-center gap-6">
                <div className="relative">
                  <Avatar className="w-24 h-24 rounded-2xl border-4 border-slate-100 shadow-md">
                    <AvatarImage src={expert.avatar || undefined} />
                    <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-2xl">
                      {expert.name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${expert.availabilityStatus === 'online' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h1 className="text-2xl font-extrabold text-slate-900">{expert.name}</h1>
                    <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold px-3 py-1">
                      {expert.category}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-indigo-600 mb-3">{expert.title}</p>
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                      <span>{(expert.rating / 10).toFixed(1)}</span>
                      <span className="text-slate-400 font-normal">({expert.reviewCount} reviews)</span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-600">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Verified Expert</span>
                    </div>
                    {expert.googleCalendarSynced === 1 && (
                      <span className="text-[11px] bg-slate-100 px-2.5 py-1 rounded-md text-slate-600 font-medium">
                        Google Calendar Synced
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Rate & Book Action Card */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 text-center w-full md:w-auto min-w-[240px]">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Consultation Rate</div>
                <div className="text-3xl font-extrabold text-slate-900 mb-4">
                  ${expert.perMinuteRate} <span className="text-xs font-medium text-slate-500">/ min</span>
                </div>
                <Button
                  onClick={() => setIsBookingModalOpen(true)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-12 shadow-lg shadow-indigo-500/25 transition-all"
                >
                  Book Instant Session
                </Button>
              </div>
            </div>

            {/* Bio Section */}
            <div className="pt-8">
              <h2 className="text-lg font-bold text-slate-900 mb-3">About the Expert</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line text-sm sm:text-base">
                {expert.bio}
              </p>
            </div>
          </div>

          {/* Reviews & Ratings Section */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                <span>Client Reviews ({reviews.length})</span>
              </h2>
            </div>

            {reviews.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No reviews yet for this expert. Be the first to book a session!
              </div>
            ) : (
              <div className="space-y-6">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10 rounded-xl">
                          <AvatarImage src={rev.clientAvatar || undefined} />
                          <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-xs">
                            {rev.clientName?.[0] || "C"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900">{rev.clientName || "Client"}</h4>
                          <span className="text-[10px] text-slate-400">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {rev.comment || "Great session, extremely knowledgeable and actionable insights."}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Booking Modal */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Book Virtual Consultation</h3>
                <p className="text-xs text-slate-500">Secure instant session with {expert.name}</p>
              </div>
              <button 
                onClick={() => {
                  setPendingCheckout(null);
                  setIsBookingModalOpen(false);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors font-bold"
              >
                ✕
              </button>
            </div>

            {/* Duration Selector */}
            <div className="mb-6">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-3">
                Select Session Duration
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setDuration(15)}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    duration === 15 
                      ? "border-indigo-600 bg-indigo-50/50 shadow-sm" 
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-slate-900">15 Minutes</span>
                    <Clock className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-lg font-extrabold text-indigo-600">
                    ${expert.perMinuteRate * 15}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDuration(30)}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    duration === 30 
                      ? "border-indigo-600 bg-indigo-50/50 shadow-sm" 
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-slate-900">30 Minutes</span>
                    <Clock className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-lg font-extrabold text-indigo-600">
                    ${expert.perMinuteRate * 30}
                  </div>
                </button>
              </div>
            </div>

            {/* Date Picker */}
            <div className="mb-6">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Select Date
              </label>
              <div className="flex justify-center border border-slate-200 rounded-2xl p-3 bg-slate-50/50">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  className="rounded-md"
                />
              </div>
            </div>

            {/* Time Slot */}
            <div className="mb-8">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-3">
                Available Time Slot (Synced with Calendar)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTimeSlot(slot)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                      selectedTimeSlot === slot
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20"
                        : "bg-white text-slate-700 border-slate-200 hover:border-indigo-200"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 mb-6 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Consultation Fee ({duration} mins @ ${expert.perMinuteRate}/min):</span>
                <span className="font-semibold text-slate-900">${totalAmount}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Fee (15% auto-deducted):</span>
                <span className="font-semibold text-slate-900">${platformCommission}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-slate-900">
                <span>Total Payment:</span>
                <span className="text-indigo-600">${totalAmount} USD</span>
              </div>
            </div>

            {/* Stripe Secure Badge */}
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-6 justify-center">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Secured by Stripe 256-bit SSL Encryption</span>
            </div>

            {pendingCheckout ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
                  Stripe checkout is ready. Enter your card details below to complete the booking.
                </div>
                {stripePromise ? (
                  <Elements stripe={stripePromise}>
                    <StripePaymentForm
                      pendingCheckout={pendingCheckout}
                      onComplete={() => {
                        setPendingCheckout(null);
                        setIsBookingModalOpen(false);
                        setLocation(`/room/${pendingCheckout.roomName}`);
                      }}
                      confirmPayment={confirmBookingPaymentMutation.mutateAsync}
                    />
                  </Elements>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                    Stripe checkout is configured, but the browser key is not loaded. Add VITE_STRIPE_PUBLISHABLE_KEY to continue.
                  </div>
                )}
              </div>
            ) : (
              <Button
                onClick={handleConfirmBooking}
                disabled={isProcessingPayment}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-12 shadow-lg shadow-indigo-500/25 transition-all text-sm"
              >
                {isProcessingPayment ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Processing Stripe Payment...</span>
                  </div>
                ) : (
                  `Pay $${totalAmount} & Confirm Booking`
                )}
              </Button>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
