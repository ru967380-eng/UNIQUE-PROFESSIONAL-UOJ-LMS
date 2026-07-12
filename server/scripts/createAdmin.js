/**
 * Run this once to create your first admin account:
 *   node scripts/createAdmin.js
 *
 * After that, log in as this admin and use the Admin Dashboard to create
 * any further admin, teacher, or student accounts.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const readline = require("readline");
const User = require("../models/User");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const name = await ask("Admin name: ");
  const email = await ask("Admin email: ");
  const password = await ask("Admin password (min 6 chars): ");

  const existing = await User.findOne({ email });
  if (existing) {
    console.log("A user with this email already exists. Aborting.");
    process.exit(1);
  }

  const admin = await User.create({
    name,
    email,
    password,
    role: "admin",
    isVerified: true,
  });

  console.log(`\nAdmin account created: ${admin.email}`);
  console.log("You can now log in at /login with these credentials.");
  process.exit(0);
})();
