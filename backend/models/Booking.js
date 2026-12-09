
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    // Customer Information
    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    customerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    // Selected Bike
    bike: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bike",
      required: true,
    },

    // Rental Dates
    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    rentalDays: {
      type: Number,
      required: true,
      min: 1,
    },

    // Actual Return Information
    returnedAt: {
      type: Date,
      default: null,
    },

    actualRentalDays: {
      type: Number,
      default: null,
      min: 1,
    },

    // Payment Information
    pricePerDay: {
      type: Number,
      required: true,
      min: 0,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["eSewa", "Cash"],
      default: "Cash",
    },

    paymentStatus: {
      type: String,
      enum: [
        "Pending",
        "Successful",
        "Failed",
        "Refunded",
      ],
      default: "Pending",
    },

    // Manual eSewa Verification
    paymentScreenshot: {
      type: String,
      default: null,
    },

    transactionId: {
      type: String,
      trim: true,
      default: null,
    },

    paymentVerifiedAt: {
      type: Date,
      default: null,
    },

    // Booking Status
    bookingStatus: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Rejected",
        "Cancelled",
        "Completed",
      ],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
