
require("dotenv").config();

const connectDB = require("./config/db");
const Bike = require("./models/Bike");

const bikes = [
  {
    name: "Crossfire RM 250",
    category: "Dirt Bike",
    engine: "250 CC",
    transmission: "Manual",
    fuel: "Petrol",
    price: 2500,
    totalCount: 5,
    image: "/images/crossfire-rm-250.jpg",
    description: "A powerful dirt bike for off-road adventures.",
  },
  {
    name: "Crossfire CX 300",
    category: "Dirt Bike",
    engine: "300 CC",
    transmission: "Manual",
    fuel: "Petrol",
    price: 3000,
    totalCount: 5,
    image: "/images/crossfire-cx-300.jpg",
    description: "Built for exciting rides and challenging terrain.",
  },
  {
    name: "KTM 390 R",
    category: "ADV Bike",
    engine: "390 CC",
    transmission: "Manual",
    fuel: "Petrol",
    price: 5000,
    totalCount: 5,
    image: "/images/ktm-390-r.jpg",
    description: "An adventure motorcycle for touring and exploration.",
  },
  {
    name: "Himalayan 450",
    category: "ADV Bike",
    engine: "450 CC",
    transmission: "Manual",
    fuel: "Petrol",
    price: 4500,
    totalCount: 5,
    image: "/images/himalayan-450.jpg",
    description: "Designed for long journeys and mountain adventures.",
  },
  {
    name: "TVS Ntorq 125",
    category: "Scooter",
    engine: "125 CC",
    transmission: "Automatic",
    fuel: "Petrol",
    price: 1500,
    totalCount: 5,
    image: "/images/ntorq-125.jpg",
    description: "A sporty scooter suitable for everyday travel.",
  },
  {
    name: "Yamaha RayZR 125",
    category: "Scooter",
    engine: "125 CC",
    transmission: "Automatic",
    fuel: "Petrol",
    price: 1400,
    totalCount: 5,
    image: "/images/rayzr-125.jpg",
    description: "A lightweight scooter for comfortable city rides.",
  },
];

const seedBikes = async () => {
  try {
    await connectDB();

    const existingCount = await Bike.countDocuments();

    if (existingCount > 0) {
      console.log(`Database already contains ${existingCount} bikes.`);
      console.log("No bikes were inserted to avoid duplicates.");
      process.exit(0);
    }

    await Bike.insertMany(bikes);

    console.log("Successfully added all 6 bikes!");

    process.exit(0);
  } catch (error) {
    console.error("Error adding bikes:", error.message);
    process.exit(1);
  }
};

seedBikes();
