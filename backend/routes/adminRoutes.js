
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Admin = require("../models/Admin");
const Booking = require("../models/Booking");
const Bike = require("../models/Bike");

// =====================================
// ADMIN LOGIN (PUBLIC ROUTE)
// =====================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const admin = await Admin.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        role: admin.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Admin login failed.",
    });
  }
});

// =====================================
// VERIFY ADMIN AUTHENTICATION
// =====================================
router.get("/verify", authMiddleware, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Admin authentication verified successfully.",
    admin: req.admin,
  });
});

// =====================================
// ADMIN DASHBOARD DATA
// =====================================
router.get("/dashboard", authMiddleware, async (req, res) => {
  try {
    const [
      totalBookings,
      totalBikes,
      totalCustomers,
      pendingBookings,
      revenueResult,
      recentBookings,
    ] = await Promise.all([
      Booking.countDocuments(),

      Bike.countDocuments(),

      Booking.distinct("customerEmail"),

      Booking.countDocuments({
        bookingStatus: "Pending",
      }),

      Booking.aggregate([
        {
          $match: {
            paymentStatus: "Successful",
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalPrice" },
          },
        },
      ]),

      Booking.find()
        .populate("bike", "name category price")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully.",
      stats: {
        totalBookings,
        totalRevenue,
        totalBikes,
        totalCustomers: totalCustomers.length,
        pendingBookings,
      },
      recentBookings,
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard data.",
    });
  }
});

// =====================================
// PAYMENT MANAGEMENT
// GET /api/admin/payments
// =====================================
router.get("/payments", authMiddleware, async (req, res) => {
  try {
    const { status, method } = req.query;

    const allowedStatuses = [
      "Pending",
      "Successful",
      "Failed",
      "Refunded",
    ];

    const allowedMethods = ["Cash", "eSewa"];

    const filter = {};

    if (status && status !== "All") {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status.",
        });
      }

      filter.paymentStatus = status;
    }

    if (method && method !== "All") {
      if (!allowedMethods.includes(method)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment method.",
        });
      }

      filter.paymentMethod = method;
    }

    const payments = await Booking.find(filter)
      .populate("bike", "name category")
      .sort({ createdAt: -1 });

    const summary = {
      totalPayments: payments.length,
      pending: payments.filter(
        (payment) => payment.paymentStatus === "Pending"
      ).length,
      successful: payments.filter(
        (payment) => payment.paymentStatus === "Successful"
      ).length,
      failed: payments.filter(
        (payment) => payment.paymentStatus === "Failed"
      ).length,
      refunded: payments.filter(
        (payment) => payment.paymentStatus === "Refunded"
      ).length,
      totalRevenue: payments
        .filter((payment) => payment.paymentStatus === "Successful")
        .reduce(
          (total, payment) => total + Number(payment.totalPrice || 0),
          0
        ),
    };

    return res.status(200).json({
      success: true,
      message: "Payment records fetched successfully.",
      summary,
      payments,
    });
  } catch (error) {
    console.error("Payment records error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment records.",
    });
  }
});

// =====================================
// CUSTOMER MANAGEMENT
// GET /api/admin/customers
// =====================================
router.get("/customers", authMiddleware, async (req, res) => {
  try {
    const customers = await Booking.aggregate([
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $group: {
          _id: {
            $toLower: {
              $ifNull: ["$customerEmail", ""],
            },
          },

          customerName: {
            $first: "$customerName",
          },

          customerEmail: {
            $first: "$customerEmail",
          },

          customerPhone: {
            $first: "$customerPhone",
          },

          totalBookings: {
            $sum: 1,
          },

          successfulBookings: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "Successful"] },
                1,
                0,
              ],
            },
          },

          totalSpent: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "Successful"] },
                "$totalPrice",
                0,
              ],
            },
          },

          latestBooking: {
            $first: "$createdAt",
          },
        },
      },
      {
        $sort: {
          latestBooking: -1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Customer records fetched successfully.",
      totalCustomers: customers.length,
      customers,
    });
  } catch (error) {
    console.error("Customer records error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer records.",
    });
  }
});

module.exports = router;
