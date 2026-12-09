
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");

const Bike = require("../models/Bike");
const Booking = require("../models/Booking");
const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// CALCULATE MAXIMUM OVERLAPPING BOOKINGS
// =====================================
const getMaximumBookedCount = async (
  bikeId,
  startDate,
  endDate
) => {
  const bookings = await Booking.find({
    bike: bikeId,
    bookingStatus: "Accepted",
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
  }).select("startDate endDate");

  const events = [];

  bookings.forEach((booking) => {
    const overlapStart = Math.max(
      booking.startDate.getTime(),
      startDate.getTime()
    );

    const overlapEnd = Math.min(
      booking.endDate.getTime(),
      endDate.getTime()
    );

    events.push({
      time: overlapStart,
      change: 1,
    });

    events.push({
      time: overlapEnd,
      change: -1,
    });
  });

  // Process returns before new pickups at the same time.
  events.sort(
    (a, b) => a.time - b.time || a.change - b.change
  );

  let activeBookings = 0;
  let maximumBooked = 0;

  for (const event of events) {
    activeBookings += event.change;

    maximumBooked = Math.max(
      maximumBooked,
      activeBookings
    );
  }

  return maximumBooked;
};

// =====================================
// GET ALL BIKES WITH AVAILABILITY
// PUBLIC ROUTE
// =====================================
router.get("/", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let rentalStart;
    let rentalEnd;

    // Validate selected rental dates.
    if (startDate || endDate) {
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: "Please provide both pickup and return dates.",
        });
      }

      rentalStart = new Date(startDate);
      rentalEnd = new Date(endDate);

      if (
        Number.isNaN(rentalStart.getTime()) ||
        Number.isNaN(rentalEnd.getTime()) ||
        rentalEnd <= rentalStart
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid rental dates.",
        });
      }
    }

    const bikes = await Bike.find().sort({
      createdAt: -1,
    });

    const bikesWithAvailability = await Promise.all(
      bikes.map(async (bike) => {
        let bookedCount = 0;

        if (rentalStart && rentalEnd) {
          // Availability for selected rental dates.
          bookedCount = await getMaximumBookedCount(
            bike._id,
            rentalStart,
            rentalEnd
          );
        } else {
          // Availability right now.
          const now = new Date();

          bookedCount = await Booking.countDocuments({
            bike: bike._id,
            bookingStatus: "Accepted",
            startDate: { $lte: now },
            endDate: { $gt: now },
          });
        }

        const availableCount = Math.max(
          0,
          bike.totalCount - bookedCount
        );

        return {
          ...bike.toObject(),
          availableCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: bikesWithAvailability.length,
      bikes: bikesWithAvailability,
    });
  } catch (error) {
    console.error("Fetch bikes with availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bikes.",
    });
  }
});

// =====================================
// ADD NEW BIKE (ADMIN ONLY)
// =====================================
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      name,
      category,
      engine,
      transmission,
      fuel,
      price,
      totalCount,
      image,
      description,
    } = req.body;

    if (
      !name ||
      !category ||
      !engine ||
      !transmission ||
      !fuel ||
      price === undefined ||
      !image ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required bike details.",
      });
    }

    const bikePrice = Number(price);

    const bikeCount =
      totalCount === undefined ? 5 : Number(totalCount);

    if (!Number.isFinite(bikePrice) || bikePrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be greater than zero.",
      });
    }

    if (
      !Number.isInteger(bikeCount) ||
      bikeCount < 0 ||
      bikeCount > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Bike inventory must be between 0 and 5.",
      });
    }

    const bike = await Bike.create({
      name,
      category,
      engine,
      transmission,
      fuel,
      price: bikePrice,
      totalCount: bikeCount,
      image,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Bike added successfully.",
      bike,
    });
  } catch (error) {
    console.error("Add bike error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to add bike.",
    });
  }
});

// =====================================
// UPDATE BIKE (ADMIN ONLY)
// =====================================
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID.",
      });
    }

    const allowedFields = [
      "name",
      "category",
      "engine",
      "transmission",
      "fuel",
      "price",
      "totalCount",
      "image",
      "description",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid bike information provided.",
      });
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);

      if (
        !Number.isFinite(updates.price) ||
        updates.price <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Price must be greater than zero.",
        });
      }
    }

    if (updates.totalCount !== undefined) {
      updates.totalCount = Number(updates.totalCount);

      if (
        !Number.isInteger(updates.totalCount) ||
        updates.totalCount < 0 ||
        updates.totalCount > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Bike inventory must be between 0 and 5.",
        });
      }
    }

    const bike = await Bike.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Bike not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Bike updated successfully.",
      bike,
    });
  } catch (error) {
    console.error("Update bike error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update bike.",
    });
  }
});

// =====================================
// DELETE BIKE (ADMIN ONLY)
// =====================================
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID.",
      });
    }

    const bike = await Bike.findById(id);

    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Bike not found.",
      });
    }

    // Prevent deletion if booking records reference this bike.
    const existingBookings = await Booking.countDocuments({
      bike: id,
    });

    if (existingBookings > 0) {
      return res.status(400).json({
        success: false,
        message:
          "This bike has booking records and cannot be deleted. Set its inventory to 0 instead.",
      });
    }

    await Bike.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Bike deleted successfully.",
    });
  } catch (error) {
    console.error("Delete bike error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete bike.",
    });
  }
});

module.exports = router;
