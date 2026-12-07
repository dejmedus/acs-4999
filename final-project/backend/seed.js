import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Path from "./models/Path.js";

const accounts = [
  {
    email: "demo@example.com",
    paths: [
      ["Axolotl", "Salamander", "Amphibian"],
      ["Petra", "Nabataeans"],
      ["Fermi paradox", "Drake equation"],
      ["Antikythera mechanism", "Analog computer"],
      ["Hydrothermal vent", "Chemosynthesis"],
      ["Voynich manuscript", "Cryptography"],
      ["Mycelium", "Fungus"],
      ["Potato", "Inca Empire"]
    ]
  },
  {
    email: "demo2@example.com",
    paths: [
      ["Rube Goldberg machine", "Chain reaction"],
      ["Cat", "Domestication"]
    ]
  }
];

try {
  if (!process.env.MONGO_URI)
    throw new Error("Add MONGO_URI to backend/.env first");
  await mongoose.connect(process.env.MONGO_URI);
  await User.init();
  const passwordHash = await bcrypt.hash("password", 12);
  let added = 0;

  for (const account of accounts) {
    const user = await User.findOneAndUpdate(
      { email: account.email },
      { $setOnInsert: { email: account.email, passwordHash } },
      { upsert: true, returnDocument: "after", runValidators: true }
    ).exec();

    for (const titles of account.paths) {
      const result = await Path.updateOne(
        { title: titles[0], createdBy: user._id },
        {
          $setOnInsert: {
            title: titles[0],
            createdBy: user._id,
            steps: titles.map((articleTitle) => ({ articleTitle }))
          }
        },
        { upsert: true, runValidators: true }
      ).exec();
      added += result.upsertedCount;
    }
  }

  console.log(`Added ${added} paths`);
  console.log("Demo accounts: demo@example.com / demo2@example.com");
  console.log("New demo accounts use password: password");
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
