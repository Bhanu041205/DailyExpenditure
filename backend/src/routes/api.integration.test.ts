import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app.js";
import { prisma } from "../lib/prisma.js";

const origin = "http://localhost:5173";
const signUp = async (agent: ReturnType<typeof request.agent>, email: string) => {
  const response = await agent.post("/api/auth/sign-up/email")
    .set("Origin", origin)
    .send({ name: "Test User", email, password: "test-password-12345" });
  expect(response.status, JSON.stringify(response.body)).toBeLessThan(300);
};

describe("authenticated expense API", () => {
  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("blocks anonymous access", async () => {
    await request(app).get("/api/expenses").expect(401);
  });

  it("supports auth, CRUD, analytics, budgets, recurring, export and per-user isolation", async () => {
    const userA = request.agent(app);
    const userB = request.agent(app);
    await signUp(userA, "daily-a@example.test");
    await signUp(userB, "daily-b@example.test");

    await userA.get("/api/me").expect(200);
    await userA.post("/api/budgets").send({
      name: "Food limit",
      category: "Food",
      amount: 100,
      period: "MONTHLY",
      startDate: new Date(Date.now() - 86400000).toISOString(),
      alertAt: 80,
    }).expect(201);

    const created = await userA.post("/api/expenses").send({
      title: "Lunch",
      category: "Food",
      amount: 85,
      currency: "INR",
      description: "Test transaction",
      date: new Date().toISOString(),
    }).expect(201);
    const expenseId = created.body.id as string;

    const updated = await userA.patch(`/api/expenses/${expenseId}`)
      .send({ title: "Team lunch" }).expect(200);
    expect(updated.body.title).toBe("Team lunch");

    const notifications = await userA.get("/api/notifications").expect(200);
    expect(notifications.body.some((item: { type: string }) => item.type === "BUDGET_WARNING")).toBe(true);

    const recurring = await userA.post("/api/recurring").send({
      title: "Internet",
      category: "Utilities",
      amount: 500,
      currency: "INR",
      frequency: "MONTHLY",
      nextRunAt: new Date(Date.now() - 1000).toISOString(),
    }).expect(201);
    await userA.post(`/api/recurring/${recurring.body.id}/run`).expect(201);

    const overview = await userA.get("/api/analytics/overview").expect(200);
    expect(overview.body.totalTransactions).toBe(2);
    expect(overview.body.totalSpent).toBe(585);

    const listB = await userB.get("/api/expenses").expect(200);
    expect(listB.body.items).toHaveLength(0);
    await userB.get(`/api/expenses/${expenseId}`).expect(404);

    const csv = await userA.get("/api/export/expenses.csv").expect(200);
    expect(csv.headers["content-type"]).toContain("text/csv");
    expect(csv.text).toContain("Team lunch");

    await userA.delete(`/api/expenses/${expenseId}`).expect(204);
    const listA = await userA.get("/api/expenses").expect(200);
    expect(listA.body.total).toBe(1);
  });
});
