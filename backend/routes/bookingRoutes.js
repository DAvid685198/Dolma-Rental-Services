
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const Booking = require("../models/Booking");
const Bike = require("../models/Bike");
const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// CONFIGURE PAYMENT SCREENSHOT UPLOAD
// =====================================

const uploadDirectory = path.join(
  __dirname,
  "../uploads/payment-screenshots"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname).toLowerCase();

    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error("Only JPG, PNG, and WebP images are allowed.")
      );
    }
  },
});

// =====================================
// CHECK BIKE AVAILABILITY
// =====================================

const hasAvailableCapacity = async (
  bikeId,
  startDate,
  endDate,
  totalCount,
  excludeBookingId = null
) => {
  const query = {
    bike: bikeId,
    bookingStatus: "Accepted",
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const overlappingBookings = await Booking.find(query);

  const datePoints = [
    startDate.getTime(),
    endDate.getTime(),
    ...overlappingBookings.map((item) =>
      item.startDate.getTime()
    ),
    ...overlappingBookings.map((item) =>
      item.endDate.getTime()
    ),
  ];

  const sortedPoints = [...new Set(datePoints)].sort(
    (a, b) => a - b
  );

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const midpoint =
      (sortedPoints[i] + sortedPoints[i + 1]) / 2;

    if (
      midpoint >= startDate.getTime() &&
      midpoint < endDate.getTime()
    ) {
      const activeCount = overlappingBookings.filter(
        (item) =>
          item.startDate.getTime() <= midpoint &&
          item.endDate.getTime() > midpoint
      ).length;

      if (activeCount >= totalCount) {
        return false;
      }
    }
  }

  return true;
};

// =====================================
// CREATE A NEW CUSTOMER BOOKING
// =====================================

router.post(
  "/",
  upload.single("paymentScreenshot"),
  async (req, res) => {
    try {
      const {
        customerName,
        customerEmail,
        customerPhone,
        bikeId,
        startDate,
        endDate,
        paymentMethod,
        transactionId,
      } = req.body;

      if (
        !customerName ||
        !customerEmail ||
        !customerPhone ||
        !bikeId ||
        !startDate ||
        !endDate ||
        !paymentMethod
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide all required booking details.",
        });
      }

      if (!["Cash", "eSewa"].includes(paymentMethod)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment method.",
        });
      }

      if (paymentMethod === "eSewa") {
        if (!req.file || !transactionId?.trim()) {
          return res.status(400).json({
            success: false,
            message:
              "Please upload your eSewa payment screenshot and enter the transaction ID.",
          });
        }
      }

      if (!mongoose.Types.ObjectId.isValid(bikeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid bike selection.",
        });
      }

      const selectedBike = await Bike.findById(bikeId);

      if (!selectedBike) {
        return res.status(404).json({
          success: false,
          message: "Bike not found.",
        });
      }

      const start = new Date(startDate);
      const end = new Date(endDate);

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
      ) {
        return res.status(400).json({
          success: false,
          message: "Please select valid rental dates.",
        });
      }

      if (
        !Number.isInteger(selectedBike.totalCount) ||
        selectedBike.totalCount < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Bike availability information is invalid.",
        });
      }

      const rentalDays = Math.ceil(
        (end - start) / (1000 * 60 * 60 * 24)
      );

      const available = await hasAvailableCapacity(
        bikeId,
        start,
        end,
        selectedBike.totalCount
      );

      if (!available) {
        return res.status(400).json({
          success: false,
          message:
            "Sorry! This bike is not available for the selected dates. Please choose different dates.",
        });
      }

      const pricePerDay = selectedBike.price;
      const totalPrice = rentalDays * pricePerDay;

      const booking = await Booking.create({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        customerPhone: customerPhone.trim(),

        bike: bikeId,

        startDate: start,
        endDate: end,
        rentalDays,

        pricePerDay,
        totalPrice,

        paymentMethod,

        paymentStatus: "Pending",
        bookingStatus: "Pending",

        paymentScreenshot: req.file
          ? `/uploads/payment-screenshots/${req.file.filename}`
          : null,

        transactionId:
          paymentMethod === "eSewa"
            ? transactionId.trim()
            : null,
      });

      return res.status(201).json({
        success: true,
        message:
          paymentMethod === "eSewa"
            ? "Booking submitted. Your eSewa payment is waiting for admin verification."
            : "Booking request submitted. Please pay cash at the rental shop after admin approval.",
        booking,
      });
    } catch (error) {
      console.error("Create booking error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to create booking.",
      });
    }
  }
);

// =====================================
// GET ALL BOOKINGS (ADMIN ONLY)
// =====================================

router.get("/", authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("bike", "name category price")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Fetch bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bookings.",
    });
  }
});

// =====================================
// VERIFY ESEWA PAYMENT (ADMIN ONLY)
// =====================================

router.patch(
  "/:id/verify-payment",
  authMiddleware,
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id);

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      if (booking.paymentMethod !== "eSewa") {
        return res.status(400).json({
          success: false,
          message: "This booking does not use eSewa.",
        });
      }

      if (booking.bookingStatus !== "Pending") {
        return res.status(400).json({
          success: false,
          message: "Only pending bookings can be verified.",
        });
      }

      if (booking.paymentStatus !== "Pending") {
        return res.status(400).json({
          success: false,
          message: "Payment has already been processed.",
        });
      }

      booking.paymentStatus = "Successful";
      booking.paymentVerifiedAt = new Date();

      await booking.save();

      return res.status(200).json({
        success: true,
        message: "eSewa payment verified successfully.",
        booking,
      });
    } catch (error) {
      console.error("Verify payment error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to verify payment.",
      });
    }
  }
);

// =====================================
// ACCEPT BOOKING (ADMIN ONLY)
// =====================================

router.patch("/:id/accept", authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.bookingStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending bookings can be accepted.",
      });
    }

    if (
      booking.paymentMethod === "eSewa" &&
      booking.paymentStatus !== "Successful"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please verify the eSewa payment before accepting this booking.",
      });
    }

    const bike = await Bike.findById(booking.bike);

    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "The selected bike no longer exists.",
      });
    }

    const available = await hasAvailableCapacity(
      booking.bike,
      booking.startDate,
      booking.endDate,
      bike.totalCount,
      booking._id
    );

    if (!available) {
      return res.status(400).json({
        success: false,
        message:
          "Not enough bikes are available for these dates. Another booking may already have been accepted.",
      });
    }

    booking.bookingStatus = "Accepted";

    // Cash is considered paid only when admin accepts
    // after physically receiving payment at the shop.
    if (booking.paymentMethod === "Cash") {
      booking.paymentStatus = "Successful";
      booking.paymentVerifiedAt = new Date();
    }

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking accepted successfully.",
      booking,
    });
  } catch (error) {
    console.error("Accept booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to accept booking.",
    });
  }
});

// =====================================
// REJECT BOOKING (ADMIN ONLY)
// =====================================

router.patch("/:id/reject", authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.bookingStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending bookings can be rejected.",
      });
    }

    booking.bookingStatus = "Rejected";

    if (
      booking.paymentMethod === "eSewa" &&
      booking.paymentStatus === "Pending"
    ) {
      booking.paymentStatus = "Failed";
    }

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking rejected successfully.",
      booking,
    });
  } catch (error) {
    console.error("Reject booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject booking.",
    });
  }
});

// =====================================
// CONFIRM BIKE RETURN (ADMIN ONLY)
// =====================================

router.patch("/:id/return", authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.bookingStatus !== "Accepted") {
      return res.status(400).json({
        success: false,
        message: "Only accepted bookings can be marked as returned.",
      });
    }

    const now = new Date();

    if (now < booking.endDate) {
      return res.status(400).json({
        success: false,
        message:
          "The expected return date has not been reached yet.",
      });
    }

    const actualRentalDays = Math.max(
      1,
      Math.ceil(
        (now - booking.startDate) / (1000 * 60 * 60 * 24)
      )
    );

    booking.bookingStatus = "Completed";
    booking.returnedAt = now;
    booking.actualRentalDays = actualRentalDays;

    await booking.save();

    const updatedBooking = await Booking.findById(booking._id)
      .populate("bike", "name category price");

    return res.status(200).json({
      success: true,
      message: "Bike return confirmed successfully.",
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("Confirm bike return error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to confirm bike return.",
    });
  }
});

// =====================================
// MULTER ERROR HANDLING
// =====================================

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Screenshot must be smaller than 5 MB."
          : error.message,
    });
  }

  if (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  next();
});

module.exports = router;
