import { z } from "zod";
import mongoose from "mongoose";
import { expertProcedure, publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { connectDatabase } from "../mongodb";
import {
  User,
  Expert,
  Booking,
  Review,
  Notification,
  AvailabilitySlot,
  CalendarIntegration,
} from "../models";
import { TRPCError } from "@trpc/server";
import { createPaymentIntent, verifyPaymentIntent } from "../_core/payments";
import { ENV, isAgoraConfigured } from "../_core/env";
import { createAgoraRtcToken } from "../_core/agora";

const toId = (id: string | mongoose.Types.ObjectId) =>
  mongoose.Types.ObjectId.isValid(id)
    ? new mongoose.Types.ObjectId(String(id))
    : new mongoose.Types.ObjectId();

export function validateBookingInput(startTime: string, durationMinutes: number) {
  const duration = Number(durationMinutes);
  if (!Number.isFinite(duration) || duration <= 0 || duration % 15 !== 0 || duration > 240) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Session duration must be a multiple of 15 minutes up to 240 minutes",
    });
  }

  const parsedStart = new Date(startTime);
  if (Number.isNaN(parsedStart.getTime())) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Start time must be a valid ISO date string",
    });
  }

  if (parsedStart.getTime() < Date.now() + 5 * 60 * 1000) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Booking must start at least 5 minutes in the future",
    });
  }

  return { startTime: parsedStart, durationMinutes: duration };
}

function normalizeSearchTerm(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function assertBookingStatusTransition(currentStatus: string, nextStatus: string): void {
  const allowedTransitions: Record<string, string[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  };

  if (!allowedTransitions[currentStatus]?.includes(nextStatus)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Cannot move booking from ${currentStatus} to ${nextStatus}`,
    });
  }
}

function getSortOptions(sort?: string, direction?: "asc" | "desc"): Record<string, 1 | -1> {
  const normalizedDirection: 1 | -1 = direction === "asc" ? 1 : -1;

  switch (sort) {
    case "rating":
      return { rating: normalizedDirection };
    case "price":
      return { hourlyRate: normalizedDirection };
    case "name":
      return { title: normalizedDirection };
    default:
      return { rating: -1, reviewCount: -1 };
  }
}

export const expertisenowRouter = router({
  // Seed initial demo experts if none exist
  seedExperts: publicProcedure.mutation(async () => {
    await connectDatabase();

    const existing = await Expert.findOne();
    if (existing) {
      return { success: true, message: "Already seeded" };
    }

    const demoExperts = [
      {
        name: "Elena Rostova, CPA",
        email: "elena@expertisenow.com",
        title: "Senior Tax Accountant & IRS Resolution Specialist",
        category: "Tax & Finance",
        bio: "Over 15 years helping startups, digital nomads, and high-net-worth individuals optimize taxes, navigate multi-state compliance, and resolve complex IRS audits swiftly.",
        hourlyRate: 240,
        perMinuteRate: 4,
        availabilityStatus: "online" as const,
        rating: 49,
        reviewCount: 42,
        totalEarnings: 3600,
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400",
      },
      {
        name: "Marcus Vance",
        email: "marcus@expertisenow.com",
        title: "Principal Cloud Architect & Distributed Systems",
        category: "Software Architecture",
        bio: "Ex-AWS and Stripe architect. I help engineering teams scale microservices, optimize cloud infrastructure costs, and design bulletproof Kubernetes & serverless backends.",
        hourlyRate: 300,
        perMinuteRate: 5,
        availabilityStatus: "online" as const,
        rating: 50,
        reviewCount: 68,
        totalEarnings: 8200,
        avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=400",
      },
      {
        name: "Sarah Jenkins, CSCS",
        email: "sarah@expertisenow.com",
        title: "Elite Strength & Longevity Performance Coach",
        category: "Fitness & Health",
        bio: "Specializing in biomechanics, injury rehabilitation, customized hypertrophy programs, and biomarker-driven nutrition for busy professionals and endurance athletes.",
        hourlyRate: 180,
        perMinuteRate: 3,
        availabilityStatus: "online" as const,
        rating: 48,
        reviewCount: 31,
        totalEarnings: 2400,
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
      },
      {
        name: "David K. Sterling, Esq.",
        email: "david@expertisenow.com",
        title: "Tech Startup Counsel & IP Attorney",
        category: "Legal",
        bio: "Advising founders on seed rounds, SaaS term sheets, trademark registration, US corporate formation (Delaware C-Corp), and cross-border commercial contracts.",
        hourlyRate: 360,
        perMinuteRate: 6,
        availabilityStatus: "busy" as const,
        rating: 49,
        reviewCount: 54,
        totalEarnings: 6500,
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400",
      },
      {
        name: "Aisha Patel",
        email: "aisha@expertisenow.com",
        title: "B2B SaaS Growth & Go-To-Market Advisor",
        category: "Business & Growth",
        bio: "Scaled three B2B SaaS startups from $0 to $10M ARR. Expert in outbound sales engines, PLG funnel optimization, pricing strategy, and Series A investor pitching.",
        hourlyRate: 250,
        perMinuteRate: 4,
        availabilityStatus: "online" as const,
        rating: 47,
        reviewCount: 29,
        totalEarnings: 3100,
        avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=400",
      },
      {
        name: "Dr. Liam Thorne",
        email: "liam@expertisenow.com",
        title: "AI Research Scientist & LLM Fine-Tuning",
        category: "Artificial Intelligence",
        bio: "Ph.D. in Machine Learning from Stanford. Assisting companies in integrating custom LLMs, RAG pipelines, prompt engineering, and deploying cost-effective local open-source models.",
        hourlyRate: 320,
        perMinuteRate: 5,
        availabilityStatus: "online" as const,
        rating: 50,
        reviewCount: 75,
        totalEarnings: 9500,
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400",
      },
    ];

    for (const exp of demoExperts) {
      const user = await User.create({
        openId: `demo_expert_${Math.random().toString(36).substring(7)}`,
        name: exp.name,
        email: exp.email,
        role: "expert",
        avatar: exp.avatar,
        loginMethod: "email",
      });

      await Expert.create({
        userId: user._id,
        title: exp.title,
        category: exp.category,
        bio: exp.bio,
        hourlyRate: exp.hourlyRate,
        perMinuteRate: exp.perMinuteRate,
        availabilityStatus: exp.availabilityStatus,
        rating: exp.rating,
        reviewCount: exp.reviewCount,
        totalEarnings: exp.totalEarnings,
        googleCalendarSynced: 1,
        outlookCalendarSynced: 0,
      });
    }

    return { success: true, message: "Seeded 6 expert profiles successfully" };
  }),

  // List experts with filters
  listExperts: publicProcedure
    .input(
      z
        .object({
          category: z.string().optional(),
          search: z.string().optional(),
          status: z.string().optional(),
          maxRate: z.number().optional(),
          page: z.number().int().min(1).optional(),
          limit: z.number().int().min(1).max(100).optional(),
          sortBy: z.enum(["rating", "price", "name"]).optional(),
          sortDirection: z.enum(["asc", "desc"]).optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      await connectDatabase();

      const page = input?.page ?? 1;
      const limit = input?.limit ?? 0;
      const sort = getSortOptions(input?.sortBy, input?.sortDirection);
      const normalizedSearch = normalizeSearchTerm(input?.search);

      const query: Record<string, unknown> = {};

      if (input?.category && input.category !== "All") {
        query.category = new RegExp(`^${input.category.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
      }

      if (input?.status && input.status !== "all") {
        query.availabilityStatus = input.status;
      }

      if (typeof input?.maxRate === "number") {
        query.hourlyRate = { $lte: input.maxRate };
      }

      if (normalizedSearch) {
        const regex = new RegExp(normalizedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        query.$or = [
          { title: regex },
          { category: regex },
          { bio: regex },
        ];
      }

      const baseQuery = Expert.find(query).populate<{ userId: mongoose.Types.ObjectId }>("userId");
      const total = await Expert.countDocuments(query);

      const expertsDocs = await baseQuery
        .sort(sort)
        .skip(limit > 0 ? (page - 1) * limit : 0)
        .limit(limit > 0 ? limit : 0)
        .lean();

      const results = expertsDocs.map((e) => {
        const user = e.userId as unknown as {
          _id: mongoose.Types.ObjectId;
          name?: string | null;
          email?: string | null;
          avatar?: string | null;
        };
        return {
          id: e._id.toString(),
          userId: user?._id?.toString() ?? e.userId.toString(),
          title: e.title,
          category: e.category,
          bio: e.bio,
          hourlyRate: e.hourlyRate,
          perMinuteRate: e.perMinuteRate,
          availabilityStatus: e.availabilityStatus,
          rating: e.rating,
          reviewCount: e.reviewCount,
          totalEarnings: e.totalEarnings,
          googleCalendarSynced: e.googleCalendarSynced,
          outlookCalendarSynced: e.outlookCalendarSynced,
          name: user?.name ?? null,
          email: user?.email ?? null,
          avatar: user?.avatar ?? null,
        };
      });

      if (limit > 0) {
        return {
          items: results,
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        };
      }

      return results;
    }),

  // Get single expert profile with reviews
  getExpertById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      await connectDatabase();

      const expert = await Expert.findById(toId(input.id))
        .populate<{ userId: mongoose.Types.ObjectId }>("userId")
        .lean();

      if (!expert) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Expert not found" });
      }

      const user = expert.userId as unknown as {
        _id: mongoose.Types.ObjectId;
        name?: string | null;
        email?: string | null;
        avatar?: string | null;
      };

      const expertData = {
        id: expert._id.toString(),
        userId: user?._id?.toString() ?? expert.userId.toString(),
        title: expert.title,
        category: expert.category,
        bio: expert.bio,
        hourlyRate: expert.hourlyRate,
        perMinuteRate: expert.perMinuteRate,
        availabilityStatus: expert.availabilityStatus,
        rating: expert.rating,
        reviewCount: expert.reviewCount,
        totalEarnings: expert.totalEarnings,
        googleCalendarSynced: expert.googleCalendarSynced,
        outlookCalendarSynced: expert.outlookCalendarSynced,
        name: user?.name ?? null,
        email: user?.email ?? null,
        avatar: user?.avatar ?? null,
      };

      const expertReviews = await Review.find({
        expertId: expert._id,
      })
        .populate<{ clientId: mongoose.Types.ObjectId }>("clientId")
        .sort({ createdAt: -1 })
        .lean();

      const reviews = expertReviews.map((r) => {
        const client = r.clientId as unknown as {
          _id: mongoose.Types.ObjectId;
          name?: string | null;
          avatar?: string | null;
        };
        return {
          id: r._id.toString(),
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          clientName: client?.name ?? null,
          clientAvatar: client?.avatar ?? null,
        };
      });

      return { expert: expertData, reviews };
    }),

  // Get current user's expert profile if they are an expert
  getMyExpertProfile: expertProcedure.query(async ({ ctx }) => {
    await connectDatabase();

    const expert = await Expert.findOne({ userId: toId(ctx.user.id) }).lean();
    if (!expert) return null;

    return {
      id: expert._id.toString(),
      userId: expert.userId.toString(),
      title: expert.title,
      category: expert.category,
      bio: expert.bio,
      hourlyRate: expert.hourlyRate,
      perMinuteRate: expert.perMinuteRate,
      availabilityStatus: expert.availabilityStatus,
      rating: expert.rating,
      reviewCount: expert.reviewCount,
      totalEarnings: expert.totalEarnings,
      googleCalendarSynced: expert.googleCalendarSynced,
      outlookCalendarSynced: expert.outlookCalendarSynced,
    };
  }),

  // Update expert profile & rates & availability
  updateExpertProfile: expertProcedure
    .input(
      z.object({
        title: z.string(),
        category: z.string(),
        bio: z.string(),
        hourlyRate: z.number(),
        perMinuteRate: z.number(),
        availabilityStatus: z.enum(["online", "busy", "offline"]),
        googleCalendarSynced: z.number(),
        outlookCalendarSynced: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();
      const userId = toId(ctx.user.id);

      const existing = await Expert.findOne({ userId });

      if (existing) {
        existing.title = input.title;
        existing.category = input.category;
        existing.bio = input.bio;
        existing.hourlyRate = input.hourlyRate;
        existing.perMinuteRate = input.perMinuteRate;
        existing.availabilityStatus = input.availabilityStatus;
        existing.googleCalendarSynced = input.googleCalendarSynced;
        existing.outlookCalendarSynced = input.outlookCalendarSynced;
        await existing.save();
      } else {
        await User.updateOne({ _id: userId }, { $set: { role: "expert" } });
        await Expert.create({
          userId,
          title: input.title,
          category: input.category,
          bio: input.bio,
          hourlyRate: input.hourlyRate,
          perMinuteRate: input.perMinuteRate,
          availabilityStatus: input.availabilityStatus,
          googleCalendarSynced: input.googleCalendarSynced,
          outlookCalendarSynced: input.outlookCalendarSynced,
        });
      }

      return { success: true };
    }),

  // Create Booking & Simulate Secure Stripe Checkout (with automatic 15% platform commission)
  createBooking: protectedProcedure
    .input(
      z.object({
        expertId: z.string(),
        startTime: z.string(),
        durationMinutes: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const { startTime, durationMinutes } = validateBookingInput(
        input.startTime,
        input.durationMinutes
      );

      const expert = await Expert.findById(toId(input.expertId));
      if (!expert) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Expert not found" });
      }

      if (expert.userId.toString() === ctx.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You cannot book your own consultation slot",
        });
      }

      if (expert.availabilityStatus === "offline") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This expert is currently offline and unavailable for bookings",
        });
      }

      const existingBooking = await Booking.findOne({
        expertId: expert._id,
        startTime,
        status: { $in: ["pending", "confirmed"] },
      }).lean();

      if (existingBooking) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This expert already has a booking for that time slot",
        });
      }

      const amountTotal = expert.perMinuteRate * durationMinutes;
      const platformCommission =
        Math.round(amountTotal * 0.15 * 100) / 100;
      const expertEarnings =
        Math.round((amountTotal - platformCommission) * 100) / 100;

      const roomName = `expertisenow-room-${Math.random()
        .toString(36)
        .substring(2, 9)}`;

      const payment = await createPaymentIntent({
        amount: amountTotal,
        currency: "usd",
        description: `Expertisenow consultation with ${expert.title || "expert"}`,
        metadata: {
          expertId: expert._id.toString(),
          clientId: ctx.user.id,
          bookingType: "consultation",
          roomName,
        },
      });

      const booking = await Booking.create({
        expertId: expert._id,
        clientId: toId(ctx.user.id),
        startTime,
        durationMinutes,
        amountTotal,
        platformCommission,
        expertEarnings,
        status: payment.mode === "stripe" ? "pending" : "confirmed",
        paymentStatus: payment.mode === "stripe" ? "unpaid" : "paid",
        paymentIntentId: payment.paymentIntentId,
        roomName,
      });

      expert.totalEarnings += expertEarnings;
      await expert.save();

      const expertUser = await User.findById(expert.userId);
      if (expertUser) {
        await Notification.create({
          userId: expertUser._id,
          title: "New Consultation Booked",
          message: `You have a new ${durationMinutes}-minute consultation booked for ${startTime.toLocaleString()}. Fee: $${amountTotal} ($${expertEarnings} net after 15% platform fee).`,
        });
      }

      return {
        success: true,
        bookingId: booking._id.toString(),
        roomName,
        amountTotal,
        platformCommission,
        expertEarnings,
        paymentMode: payment.mode,
        paymentStatus: booking.paymentStatus,
        paymentIntentId: booking.paymentIntentId,
        clientSecret: payment.clientSecret,
      };
    }),

  confirmBookingPayment: protectedProcedure
    .input(z.object({ bookingId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const booking = await Booking.findById(toId(input.bookingId));
      if (!booking) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found" });
      }

      if (booking.clientId.toString() !== ctx.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the booking client can confirm payment",
        });
      }

      if (booking.paymentStatus === "paid" && booking.status === "confirmed") {
        return {
          success: true,
          status: booking.status,
          paymentStatus: booking.paymentStatus,
        };
      }

      if (!booking.paymentIntentId || booking.paymentIntentId.startsWith("pi_mock_")) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "This booking does not have a verifiable Stripe payment",
        });
      }

      let paymentVerified: boolean;
      try {
        paymentVerified = await verifyPaymentIntent({
          paymentIntentId: booking.paymentIntentId,
          amount: booking.amountTotal,
          currency: "usd",
        });
      } catch (error) {
        console.error("[Payments] Could not verify booking payment:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not verify payment with Stripe",
        });
      }

      if (!paymentVerified) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Stripe has not confirmed payment for this booking",
        });
      }

      booking.paymentStatus = "paid";
      booking.status = "confirmed";
      await booking.save();

      return {
        success: true,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
      };
    }),

  // Get booking details by room name (used by the Video Room)
  getBookingByRoomName: protectedProcedure
    .input(z.object({ roomName: z.string() }))
    .query(async ({ ctx, input }) => {
      await connectDatabase();

      const booking = await Booking.findOne({ roomName: input.roomName })
        .populate<{ expertId: mongoose.Types.ObjectId }>("expertId")
        .populate({ path: "expertId", populate: { path: "userId" } })
        .lean();

      if (!booking) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Booking not found for this room",
        });
      }

      const expert = booking.expertId as unknown as {
        _id: mongoose.Types.ObjectId;
        title: string;
        category: string;
        userId: { _id: mongoose.Types.ObjectId; name?: string | null; avatar?: string | null };
      };
      const expertUser = expert?.userId as unknown as {
        _id: mongoose.Types.ObjectId;
        name?: string | null;
        avatar?: string | null;
      };

      const isClient = booking.clientId.toString() === ctx.user.id;
      const isExpert = expert?.userId?._id?.toString() === ctx.user.id;
      if (!isClient && !isExpert) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have access to this session",
        });
      }

      return {
        id: booking._id.toString(),
        expertId: expert?._id?.toString() ?? booking.expertId.toString(),
        clientId: booking.clientId.toString(),
        startTime: booking.startTime,
        durationMinutes: booking.durationMinutes,
        amountTotal: booking.amountTotal,
        platformCommission: booking.platformCommission,
        expertEarnings: booking.expertEarnings,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        paymentIntentId: booking.paymentIntentId,
        roomName: booking.roomName,
        expertTitle: expert?.title ?? "",
        expertCategory: expert?.category ?? "",
        expertName: expertUser?.name ?? null,
        expertAvatar: expertUser?.avatar ?? null,
      };
    }),

  getAgoraToken: protectedProcedure
    .input(z.object({ roomName: z.string().min(1).max(64) }))
    .query(async ({ ctx, input }) => {
      await connectDatabase();

      const booking = await Booking.findOne({ roomName: input.roomName })
        .populate<{ expertId: mongoose.Types.ObjectId }>("expertId")
        .lean();

      if (!booking) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found" });
      }

      const expert = booking.expertId as unknown as {
        _id: mongoose.Types.ObjectId;
        userId: mongoose.Types.ObjectId;
      };
      const isParticipant =
        booking.clientId.toString() === ctx.user.id ||
        expert?.userId?.toString() === ctx.user.id;

      if (!isParticipant) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have access to this consultation",
        });
      }

      if (booking.status !== "confirmed" || booking.paymentStatus !== "paid") {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "A confirmed, paid booking is required to join the call",
        });
      }

      if (ENV.isProduction && booking.paymentIntentId?.startsWith("pi_mock_")) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Mock payment bookings cannot join production video calls",
        });
      }

      if (!isAgoraConfigured()) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Video calls are not configured. Contact the site administrator.",
        });
      }

      const { token, uid, expiresAt } = createAgoraRtcToken({
        appId: ENV.agoraAppId,
        appCertificate: ENV.agoraAppCertificate,
        channel: booking.roomName,
        userId: ctx.user.id,
        ttlSeconds: Math.max(60 * 60, booking.durationMinutes * 60 + 15 * 60),
      });

      return {
        appId: ENV.agoraAppId,
        channel: booking.roomName,
        token,
        uid,
        expiresAt,
      };
    }),

  // Get user's bookings (Client or Expert)
  getMyBookings: protectedProcedure.query(async ({ ctx }) => {
    await connectDatabase();
    const userId = toId(ctx.user.id);

    const expertProfile = await Expert.findOne({ userId });

    if (expertProfile) {
      const bookings = await Booking.find({ expertId: expertProfile._id })
        .populate<{ clientId: mongoose.Types.ObjectId }>("clientId")
        .sort({ startTime: -1 })
        .lean();

      const rows = bookings.map((b) => {
        const client = b.clientId as unknown as {
          _id: mongoose.Types.ObjectId;
          name?: string | null;
          email?: string | null;
          avatar?: string | null;
        };
        return {
          id: b._id.toString(),
          startTime: b.startTime,
          durationMinutes: b.durationMinutes,
          amountTotal: b.amountTotal,
          platformCommission: b.platformCommission,
          expertEarnings: b.expertEarnings,
          status: b.status,
          paymentStatus: b.paymentStatus,
          roomName: b.roomName,
          createdAt: b.createdAt,
          clientName: client?.name ?? null,
          clientEmail: client?.email ?? null,
          clientAvatar: client?.avatar ?? null,
          expertId: expertProfile._id.toString(),
          expertTitle: expertProfile.title,
        };
      });

      return { role: "expert" as const, bookings: rows, expertId: expertProfile._id.toString() };
    } else {
      const bookings = await Booking.find({ clientId: userId })
        .populate<{ expertId: mongoose.Types.ObjectId }>("expertId")
        .populate({ path: "expertId", populate: { path: "userId" } })
        .sort({ startTime: -1 })
        .lean();

      const rows = bookings.map((b) => {
        const expert = b.expertId as unknown as {
          _id: mongoose.Types.ObjectId;
          title: string;
          category: string;
          userId: { name?: string | null; avatar?: string | null };
        };
        const expertUser = expert?.userId as unknown as {
          name?: string | null;
          avatar?: string | null;
        };
        return {
          id: b._id.toString(),
          startTime: b.startTime,
          durationMinutes: b.durationMinutes,
          amountTotal: b.amountTotal,
          platformCommission: b.platformCommission,
          expertEarnings: b.expertEarnings,
          status: b.status,
          paymentStatus: b.paymentStatus,
          roomName: b.roomName,
          createdAt: b.createdAt,
          expertId: expert?._id?.toString() ?? b.expertId.toString(),
          expertTitle: expert?.title ?? "",
          expertCategory: expert?.category ?? "",
          expertName: expertUser?.name ?? null,
          expertAvatar: expertUser?.avatar ?? null,
        };
      });

      return { role: "client" as const, bookings: rows, expertId: null };
    }
  }),

  // Update booking status (e.g. complete or cancel)
  updateBookingStatus: protectedProcedure
    .input(
      z.object({
        bookingId: z.string(),
        status: z.enum(["confirmed", "completed", "cancelled"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const booking = await Booking.findById(toId(input.bookingId));
      if (!booking) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found" });
      }

      const isClient = booking.clientId.toString() === ctx.user.id;
      const isExpert =
        (await Expert.findOne({ userId: toId(ctx.user.id) }))?._id.toString() ===
        booking.expertId.toString();

      if (!isClient && !isExpert) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to update this booking",
        });
      }

      assertBookingStatusTransition(booking.status, input.status);

      if (input.status === "completed" && booking.paymentStatus !== "paid") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This booking cannot be marked completed until it is paid",
        });
      }

      booking.status = input.status;
      await booking.save();

      return { success: true };
    }),

  // Submit review & rating for a session
  submitReview: protectedProcedure
    .input(
      z.object({
        bookingId: z.string(),
        expertId: z.string(),
        rating: z.number().min(1).max(5),
        comment: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const booking = await Booking.findById(toId(input.bookingId));
      if (!booking) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found" });
      }

      if (booking.clientId.toString() !== ctx.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the client who booked the session can leave a review",
        });
      }

      const existingReview = await Review.findOne({
        bookingId: booking._id,
      });

      if (existingReview) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "A review for this booking already exists",
        });
      }

      await Review.create({
        bookingId: booking._id,
        expertId: toId(input.expertId),
        clientId: toId(ctx.user.id),
        rating: input.rating,
        comment: input.comment,
      });

      const allReviews = await Review.find({ expertId: toId(input.expertId) });
      const newCount = allReviews.length;
      const avgRating =
        Math.round(
          (allReviews.reduce((sum, r) => sum + r.rating, 0) / newCount) * 10
        ) || 0;

      await Expert.updateOne(
        { _id: toId(input.expertId) },
        { $set: { rating: avgRating, reviewCount: newCount } }
      );

      return { success: true };
    }),

  // Toggle Calendar Sync
  toggleCalendarSync: expertProcedure
    .input(
      z.object({
        provider: z.enum(["google", "outlook"]),
        synced: z.number(), // 0 or 1
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const expert = await Expert.findOne({ userId: toId(ctx.user.id) });
      if (!expert)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Expert profile required",
        });

      if (input.provider === "google") {
        expert.googleCalendarSynced = input.synced;
      } else {
        expert.outlookCalendarSynced = input.synced;
      }
      await expert.save();

      return { success: true };
    }),

  // Get calendar integrations for expert
  getCalendarIntegrations: protectedProcedure.query(async ({ ctx }) => {
    await connectDatabase();

    const expert = await Expert.findOne({ userId: toId(ctx.user.id) });
    if (!expert) return [];

    const integrations = await CalendarIntegration.find({
      expertId: expert._id,
    }).lean();

    return integrations.map((i) => ({
      id: i._id.toString(),
      expertId: i.expertId.toString(),
      provider: i.provider,
      calendarEmail: i.calendarEmail,
      accessToken: i.accessToken,
      refreshToken: i.refreshToken,
      syncEnabled: i.syncEnabled,
      lastSyncedAt: i.lastSyncedAt,
      createdAt: i.createdAt,
    }));
  }),

  // Connect or update calendar integration (Google or Outlook)
  connectCalendar: protectedProcedure
    .input(
      z.object({
        provider: z.enum(["google", "outlook"]),
        calendarEmail: z.string().email(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const expert = await Expert.findOne({ userId: toId(ctx.user.id) });
      if (!expert)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Expert profile required",
        });

      const existing = await CalendarIntegration.findOne({
        expertId: expert._id,
        provider: input.provider,
      });

      const mockAccessToken = `tok_${input.provider}_${Math.random()
        .toString(36)
        .substring(2, 15)}`;
      const mockRefreshToken = `ref_${input.provider}_${Math.random()
        .toString(36)
        .substring(2, 15)}`;

      if (existing) {
        existing.calendarEmail = input.calendarEmail;
        existing.accessToken = mockAccessToken;
        existing.refreshToken = mockRefreshToken;
        existing.syncEnabled = 1;
        existing.lastSyncedAt = new Date();
        await existing.save();
      } else {
        await CalendarIntegration.create({
          expertId: expert._id,
          provider: input.provider,
          calendarEmail: input.calendarEmail,
          accessToken: mockAccessToken,
          refreshToken: mockRefreshToken,
          syncEnabled: 1,
        });
      }

      if (input.provider === "google") {
        expert.googleCalendarSynced = 1;
      } else {
        expert.outlookCalendarSynced = 1;
      }
      await expert.save();

      return { success: true };
    }),

  // Disconnect calendar integration
  disconnectCalendar: protectedProcedure
    .input(z.object({ provider: z.enum(["google", "outlook"]) }))
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const expert = await Expert.findOne({ userId: toId(ctx.user.id) });
      if (!expert)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Expert profile required",
        });

      await CalendarIntegration.deleteMany({
        expertId: expert._id,
        provider: input.provider,
      });

      if (input.provider === "google") {
        expert.googleCalendarSynced = 0;
      } else {
        expert.outlookCalendarSynced = 0;
      }
      await expert.save();

      return { success: true };
    }),

  // Get availability slots for the current expert
  getMyAvailability: protectedProcedure.query(async ({ ctx }) => {
    await connectDatabase();

    const expert = await Expert.findOne({ userId: toId(ctx.user.id) });
    if (!expert) return [];

    const slots = await AvailabilitySlot.find({ expertId: expert._id }).lean();

    return slots.map((s) => ({
      id: s._id.toString(),
      expertId: s.expertId.toString(),
      day: s.day,
      hour: s.hour,
      isAvailable: s.isAvailable,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));
  }),

  // Update a single availability slot (upsert)
  updateAvailabilitySlot: protectedProcedure
    .input(
      z.object({
        day: z.string(),
        hour: z.string(),
        isAvailable: z.number(), // 0 or 1
      })
    )
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      const expert = await Expert.findOne({ userId: toId(ctx.user.id) });
      if (!expert)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Expert profile required",
        });

      const existing = await AvailabilitySlot.findOne({
        expertId: expert._id,
        day: input.day,
        hour: input.hour,
      });

      if (existing) {
        existing.isAvailable = input.isAvailable;
        await existing.save();
      } else {
        await AvailabilitySlot.create({
          expertId: expert._id,
          day: input.day,
          hour: input.hour,
          isAvailable: input.isAvailable,
        });
      }

      return { success: true };
    }),

  // Get notifications for current user
  getNotifications: protectedProcedure.query(async ({ ctx }) => {
    await connectDatabase();

    const list = await Notification.find({ userId: toId(ctx.user.id) })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return list.map((n) => ({
      id: n._id.toString(),
      userId: n.userId.toString(),
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
    }));
  }),

  // Mark notification as read
  markNotificationRead: protectedProcedure
    .input(z.object({ notificationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await connectDatabase();

      await Notification.updateOne(
        { _id: toId(input.notificationId), userId: toId(ctx.user.id) },
        { $set: { isRead: 1 } }
      );

      return { success: true };
    }),
});
