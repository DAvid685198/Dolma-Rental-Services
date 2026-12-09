
const mongoose = require("mongoose");

const bikeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: ["Dirt Bike", "ADV Bike", "Scooter"],
    },

    engine: {
      type: String,
      required: true,
    },

    transmission: {
      type: String,
      required: true,
    },

    fuel: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    totalCount: {
      type: Number,
      required: true,
      default: 5,
      min: 0,
      max: 5,
    },

    image: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Bike = mongoose.model("Bike", bikeSchema);

module.exports = Bike;
