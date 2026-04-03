const request = require("supertest");
const app = require("../src/app");
const { connect, disconnect, clearDatabase } = require("../src/config/setup");

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await disconnect());

const setupData = async () => {
  const res = await request(app).post("/api/auth/register").send({
    name: "Admin",
    email: "admin@test.com",
    password: "password123",
    role: "admin",
  });
  const token = res.body.data.accessToken;

  const records = [
    { title: "Salary", amount: 80000, type: "income", category: "salary", date: new Date().toISOString() },
    { title: "Freelance", amount: 20000, type: "income", category: "freelance", date: new Date().toISOString() },
    { title: "Rent", amount: 15000, type: "expense", category: "utilities", date: new Date().toISOString() },
    { title: "Food", amount: 5000, type: "expense", category: "food", date: new Date().toISOString() },
  ];

  for (const record of records) {
    await request(app)
      .post("/api/records")
      .set("Authorization", `Bearer ${token}`)
      .send(record);
  }

  return token;
};

describe("Dashboard API", () => {
  describe("GET /api/dashboard/summary", () => {
    it("should return correct income, expense, and net balance", async () => {
      const token = await setupData();
      const res = await request(app)
        .get("/api/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.totalIncome).toBe(100000);
      expect(res.body.data.summary.totalExpenses).toBe(20000);
      expect(res.body.data.summary.netBalance).toBe(80000);
      expect(res.body.data.summary.totalRecords).toBe(4);
    });

    it("viewer can access summary", async () => {
      const viewerRes = await request(app).post("/api/auth/register").send({
        name: "Viewer",
        email: "viewer@test.com",
        password: "password123",
        role: "viewer",
      });
      const token = viewerRes.body.data.accessToken;

      const res = await request(app)
        .get("/api/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
    });
  });

  describe("GET /api/dashboard/categories", () => {
    it("should return category-wise breakdown", async () => {
      const token = await setupData();
      const res = await request(app)
        .get("/api/dashboard/categories")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.breakdown).toBeInstanceOf(Array);
      expect(res.body.data.breakdown.length).toBeGreaterThan(0);
    });
  });

  describe("GET /api/dashboard/trends/monthly", () => {
    it("should return monthly trends", async () => {
      const token = await setupData();
      const res = await request(app)
        .get("/api/dashboard/trends/monthly?months=3")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.trends).toBeInstanceOf(Array);
    });
  });

  describe("GET /api/dashboard/recent", () => {
    it("should return recent activity", async () => {
      const token = await setupData();
      const res = await request(app)
        .get("/api/dashboard/recent?limit=3")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.records.length).toBeLessThanOrEqual(3);
    });
  });
});
