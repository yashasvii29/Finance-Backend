const request = require("supertest");
const app = require("../src/app");
const { connect, disconnect, clearDatabase } = require("../src/config/setup");

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await disconnect());

const createUserAndLogin = async (role = "admin") => {
  const userData = {
    name: `Test ${role}`,
    email: `${role}@test.com`,
    password: "password123",
    role,
  };
  const res = await request(app).post("/api/auth/register").send(userData);
  return res.body.data.accessToken;
};

const sampleRecord = {
  title: "Monthly Salary",
  amount: 50000,
  type: "income",
  category: "salary",
  date: new Date().toISOString(),
  notes: "August salary",
};

describe("Financial Records API", () => {
  describe("POST /api/records", () => {
    it("admin should create a record", async () => {
      const token = await createUserAndLogin("admin");
      const res = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send(sampleRecord);

      expect(res.status).toBe(201);
      expect(res.body.data.record.title).toBe(sampleRecord.title);
      expect(res.body.data.record.amount).toBe(sampleRecord.amount);
    });

    it("viewer should NOT be able to create a record", async () => {
      const token = await createUserAndLogin("viewer");
      const res = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send(sampleRecord);

      expect(res.status).toBe(403);
    });

    it("analyst should NOT be able to create a record", async () => {
      const token = await createUserAndLogin("analyst");
      const res = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send(sampleRecord);

      expect(res.status).toBe(403);
    });

    it("should reject record with missing required fields", async () => {
      const token = await createUserAndLogin("admin");
      const res = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "Incomplete" });

      expect(res.status).toBe(422);
      expect(res.body.errors).toBeDefined();
    });

    it("should reject negative amount", async () => {
      const token = await createUserAndLogin("admin");
      const res = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...sampleRecord, amount: -100 });

      expect(res.status).toBe(422);
    });
  });

  describe("GET /api/records", () => {
    let adminToken;

    beforeEach(async () => {
      adminToken = await createUserAndLogin("admin");
      await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(sampleRecord);
      await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...sampleRecord, title: "Groceries", type: "expense", category: "food", amount: 2000 });
    });

    it("should return paginated records", async () => {
      const res = await request(app)
        .get("/api/records?page=1&limit=5")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.records).toHaveLength(2);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.total).toBe(2);
    });

    it("viewer can read records", async () => {
      const viewerToken = await createUserAndLogin("viewer");
      const res = await request(app)
        .get("/api/records")
        .set("Authorization", `Bearer ${viewerToken}`);
      expect(res.status).toBe(200);
    });

    it("should filter by type", async () => {
      const res = await request(app)
        .get("/api/records?type=income")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.records.every((r) => r.type === "income")).toBe(true);
    });

    it("should filter by category", async () => {
      const res = await request(app)
        .get("/api/records?category=food")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.records.every((r) => r.category === "food")).toBe(true);
    });

    it("unauthenticated request should be rejected", async () => {
      const res = await request(app).get("/api/records");
      expect(res.status).toBe(401);
    });
  });

  describe("PATCH /api/records/:id", () => {
    it("admin should update a record", async () => {
      const token = await createUserAndLogin("admin");
      const createRes = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send(sampleRecord);

      const id = createRes.body.data.record._id;
      const res = await request(app)
        .patch(`/api/records/${id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "Updated Salary", amount: 60000 });

      expect(res.status).toBe(200);
      expect(res.body.data.record.title).toBe("Updated Salary");
      expect(res.body.data.record.amount).toBe(60000);
    });

    it("should return 404 for non-existent record", async () => {
      const token = await createUserAndLogin("admin");
      const res = await request(app)
        .patch("/api/records/64f1a2b3c4d5e6f7a8b9c0d1")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "Ghost" });

      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /api/records/:id", () => {
    it("admin should soft-delete a record", async () => {
      const token = await createUserAndLogin("admin");
      const createRes = await request(app)
        .post("/api/records")
        .set("Authorization", `Bearer ${token}`)
        .send(sampleRecord);

      const id = createRes.body.data.record._id;
      const deleteRes = await request(app)
        .delete(`/api/records/${id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(deleteRes.status).toBe(200);

      // Verify soft-deleted record is not in listings
      const listRes = await request(app)
        .get("/api/records")
        .set("Authorization", `Bearer ${token}`);

      const ids = listRes.body.data.records.map((r) => r._id);
      expect(ids).not.toContain(id);
    });
  });
});
