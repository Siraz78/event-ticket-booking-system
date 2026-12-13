const fs = require("fs");
const path = require("path");
const request = require("supertest");

const testDbPath = path.join(__dirname, "test-auth.db");
process.env.DB_PATH = testDbPath;
process.env.JWT_SECRET = "test_jwt_secret";

const createApp = require("../src/app");
const { closeDatabase } = require("../src/config/database");

describe("Auth API", () => {
  let app;

  beforeEach(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    app = createApp();
  });

  afterAll(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  test("POST /api/auth/register registers a new user and returns token", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Alice Johnson",
        email: "alice@example.com",
        password: "password123"
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      name: "Alice Johnson",
      email: "alice@example.com",
      role: "user"
    });
    expect(res.body.user.password).toBeUndefined();
  });

  test("POST /api/auth/register rejects duplicate email", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "Alice",
        email: "alice@example.com",
        password: "password123"
      });

    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Alice Two",
        email: "alice@example.com",
        password: "password456"
      });

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });

  test("POST /api/auth/register validates required fields and password length", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "",
        email: "not-an-email",
        password: "123"
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test("POST /api/auth/register rejects invalid role", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Bob",
        email: "bob@example.com",
        password: "password123",
        role: "superadmin"
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test("POST /api/auth/login logs in existing user and returns token", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "Alice",
        email: "alice@example.com",
        password: "password123"
      });

    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: "alice@example.com",
        password: "password123"
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("alice@example.com");
  });

  test("POST /api/auth/login rejects invalid credentials", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "Alice",
        email: "alice@example.com",
        password: "password123"
      });

    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: "alice@example.com",
        password: "wrongpassword"
      });

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });
});
