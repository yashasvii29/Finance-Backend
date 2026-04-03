require("dotenv").config();
const mongoose = require("mongoose");
const { User, ROLES } = require("../models/User");
const { FinancialRecord, CATEGORIES } = require("../models/FinancialRecord");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/finance_dashboard";

const users = [
  { name: "Super Admin", email: "admin@finance.com", password: "Admin@123", role: ROLES.ADMIN },
  { name: "Alice Analyst", email: "analyst@finance.com", password: "Analyst@123", role: ROLES.ANALYST },
  { name: "Victor Viewer", email: "viewer@finance.com", password: "Viewer@123", role: ROLES.VIEWER },
];

const generateRecords = (userId) => {
  const records = [];
  const now = new Date();

  for (let i = 0; i < 6; i++) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 15);
    records.push(
      {
        title: `Monthly Salary - ${month.toLocaleString("default", { month: "long" })}`,
        amount: 75000 + Math.floor(Math.random() * 5000),
        type: "income",
        category: "salary",
        date: month,
        notes: "Regular monthly salary",
        createdBy: userId,
      },
      {
        title: `Rent - ${month.toLocaleString("default", { month: "long" })}`,
        amount: 18000,
        type: "expense",
        category: "utilities",
        date: new Date(month.getFullYear(), month.getMonth(), 5),
        notes: "Monthly rent",
        createdBy: userId,
      },
      {
        title: `Groceries - ${month.toLocaleString("default", { month: "long" })}`,
        amount: 3000 + Math.floor(Math.random() * 1500),
        type: "expense",
        category: "food",
        date: new Date(month.getFullYear(), month.getMonth(), 10),
        createdBy: userId,
      },
      {
        title: `Freelance Project`,
        amount: 15000 + Math.floor(Math.random() * 10000),
        type: "income",
        category: "freelance",
        date: new Date(month.getFullYear(), month.getMonth(), 20),
        notes: "Freelance development project",
        createdBy: userId,
      }
    );
  }
  return records;
};

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    await User.deleteMany({});
    await FinancialRecord.deleteMany({});
    console.log("Cleared existing data");

    const createdUsers = await User.create(users);
    console.log(`Created ${createdUsers.length} users`);

    const admin = createdUsers.find((u) => u.role === ROLES.ADMIN);
    const records = generateRecords(admin._id);
    await FinancialRecord.create(records);
    console.log(`Created ${records.length} financial records`);

    console.log("\n--- SEED COMPLETE ---");
    console.log("Login credentials:");
    users.forEach((u) => console.log(`  ${u.role.toUpperCase()}: ${u.email} / ${u.password}`));
    console.log("---------------------\n");

    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exit(1);
  }
};

seed();
