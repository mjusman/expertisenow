import mongoose, { Schema, model, type Model } from "mongoose";

// =============================================================================
// User
// =============================================================================
export type UserRole = "user" | "client" | "expert" | "admin";

export interface IUser {
  _id: mongoose.Types.ObjectId;
  openId: string; // unique identifier (email for email/password auth)
  name: string | null;
  email: string | null;
  passwordHash: string | null;
  avatar: string | null;
  role: UserRole;
  loginMethod: string | null;
  lastSignedIn: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    openId: { type: String, required: true, unique: true },
    name: { type: String, default: null },
    email: { type: String, default: null },
    passwordHash: { type: String, default: null },
    avatar: { type: String, default: null },
    role: {
      type: String,
      enum: ["user", "client", "expert", "admin"],
      default: "user",
    },
    loginMethod: { type: String, default: null },
    lastSignedIn: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

// =============================================================================
// Expert
// =============================================================================
export interface IExpert {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  category: string;
  bio: string;
  hourlyRate: number;
  perMinuteRate: number;
  availabilityStatus: "online" | "busy" | "offline";
  rating: number; // e.g. 49 = 4.9
  reviewCount: number;
  totalEarnings: number;
  googleCalendarSynced: number;
  outlookCalendarSynced: number;
  createdAt: Date;
  updatedAt: Date;
}

const expertSchema = new Schema<IExpert>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    bio: { type: String, default: "" },
    hourlyRate: { type: Number, default: 0 },
    perMinuteRate: { type: Number, default: 0 },
    availabilityStatus: {
      type: String,
      enum: ["online", "busy", "offline"],
      default: "offline",
    },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    googleCalendarSynced: { type: Number, default: 0 },
    outlookCalendarSynced: { type: Number, default: 0 },
  },
  { timestamps: true }
);

expertSchema.index({ userId: 1 }, { unique: true });
expertSchema.index({ category: 1 });
expertSchema.index({ availabilityStatus: 1 });
expertSchema.index({ hourlyRate: 1 });
expertSchema.index({ rating: -1 });
expertSchema.index({ reviewCount: -1 });

// =============================================================================
// Booking
// =============================================================================
export interface IBooking {
  _id: mongoose.Types.ObjectId;
  expertId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  startTime: Date;
  durationMinutes: number;
  amountTotal: number;
  platformCommission: number;
  expertEarnings: number;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  paymentStatus: "unpaid" | "paid" | "refunded";
  paymentIntentId: string | null;
  roomName: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    expertId: { type: Schema.Types.ObjectId, ref: "Expert", required: true },
    clientId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    startTime: { type: Date, required: true },
    durationMinutes: { type: Number, required: true },
    amountTotal: { type: Number, default: 0 },
    platformCommission: { type: Number, default: 0 },
    expertEarnings: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refunded"],
      default: "unpaid",
    },
    paymentIntentId: { type: String, default: null },
    roomName: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

// =============================================================================
// Review
// =============================================================================
export interface IReview {
  _id: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  expertId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: "Booking", required: true },
    expertId: { type: Schema.Types.ObjectId, ref: "Expert", required: true },
    clientId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, default: "" },
  },
  { timestamps: true }
);

// =============================================================================
// Notification
// =============================================================================
export interface INotification {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  isRead: number;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    message: { type: String, default: "" },
    isRead: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// =============================================================================
// Availability Slot
// =============================================================================
export interface IAvailabilitySlot {
  _id: mongoose.Types.ObjectId;
  expertId: mongoose.Types.ObjectId;
  day: string;
  hour: string;
  isAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

const availabilitySlotSchema = new Schema<IAvailabilitySlot>(
  {
    expertId: { type: Schema.Types.ObjectId, ref: "Expert", required: true },
    day: { type: String, required: true },
    hour: { type: String, required: true },
    isAvailable: { type: Number, default: 1 },
  },
  { timestamps: true }
);

// =============================================================================
// Calendar Integration
// =============================================================================
export interface ICalendarIntegration {
  _id: mongoose.Types.ObjectId;
  expertId: mongoose.Types.ObjectId;
  provider: "google" | "outlook";
  calendarEmail: string;
  accessToken: string;
  refreshToken: string;
  syncEnabled: number;
  lastSyncedAt: Date;
  createdAt: Date;
}

const calendarIntegrationSchema = new Schema<ICalendarIntegration>(
  {
    expertId: { type: Schema.Types.ObjectId, ref: "Expert", required: true },
    provider: { type: String, enum: ["google", "outlook"], required: true },
    calendarEmail: { type: String, default: "" },
    accessToken: { type: String, default: "" },
    refreshToken: { type: String, default: "" },
    syncEnabled: { type: Number, default: 0 },
    lastSyncedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

// =============================================================================
// Models (guard against hot-reload re-definition)
// =============================================================================
export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || model<IUser>("User", userSchema);
export const Expert: Model<IExpert> =
  (mongoose.models.Expert as Model<IExpert>) ||
  model<IExpert>("Expert", expertSchema);
export const Booking: Model<IBooking> =
  (mongoose.models.Booking as Model<IBooking>) ||
  model<IBooking>("Booking", bookingSchema);
export const Review: Model<IReview> =
  (mongoose.models.Review as Model<IReview>) ||
  model<IReview>("Review", reviewSchema);
export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ||
  model<INotification>("Notification", notificationSchema);
export const AvailabilitySlot: Model<IAvailabilitySlot> =
  (mongoose.models.AvailabilitySlot as Model<IAvailabilitySlot>) ||
  model<IAvailabilitySlot>("AvailabilitySlot", availabilitySlotSchema);
export const CalendarIntegration: Model<ICalendarIntegration> =
  (mongoose.models.CalendarIntegration as Model<ICalendarIntegration>) ||
  model<ICalendarIntegration>(
    "CalendarIntegration",
    calendarIntegrationSchema
  );

export default mongoose;
