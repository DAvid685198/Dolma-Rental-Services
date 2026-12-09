
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline/promises");
const { stdin: input, stdout: output } = require("process");

require("dotenv").config();

const Admin = require("./models/Admin");

const rl = readline.createInterface({ input, output });

const createAdmin = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from your .env file.");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully!\n");

    const name = await rl.question("Enter admin name: ");
    const email = (
      await rl.question("Enter admin email: ")
    ).trim().toLowerCase();

    const password = await rl.question("Enter admin password: ");

    if (!name.trim() || !email || !password) {
      throw new Error("All fields are required.");
    }

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    const existingAdmin = await Admin.findOne({ email });

    if (existingAdmin) {
      console.log("\nAn admin with this email already exists.");
      return;
    }

    // Hash password before saving
    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await Admin.create({
      name: name.trim(),
      email,
      password: hashedPassword,
    });

    console.log("\nAdmin account created successfully!");
    console.log("Admin ID:", admin._id);
    console.log("Admin Email:", admin.email);
  } catch (error) {
    console.error("\nError:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
};

createAdmin();
