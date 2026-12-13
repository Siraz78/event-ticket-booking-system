const fs = require("fs");
const path = require("path");
const request = require("supertest");

const testDbPath = path.join(__dirname, "test-bookings.db");
process.env.DB_PATH = testDbPath;
process.env.JWT_SECRET = "test_jwt_secret";

const createApp = require("../src/app");
const { closeDatabase } = require("../src/config/database");

describe("Bookings API", () => {
  let app;
  let adminToken;
  let userToken;
  let otherUserToken;
  let upcomingEvent;
  let pastEvent;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    app = createApp();

    const adminRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Admin",
        email: "admin@test.com",
        password: "password123",
        role: "admin"
      });
    adminToken = adminRes.body.token;

    const userRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "User One",
        email: "user1@test.com",
        password: "password123"
      });
    userToken = userRes.body.token;

    const otherRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "User Two",
        email: "user2@test.com",
        password: "password123"
      });
    otherUserToken = otherRes.body.token;

    const futureRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-FUT",
        name: "Symphony Night",
        venue: "Grand Hall",
        category: "concert",
        date_time: futureDate,
        ticket_price: 80,
        seats_available: 10
      });
    upcomingEvent = futureRes.body.event;

    const pastRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-OLD",
        name: "Past Gala",
        venue: "Old Hall",
        category: "theatre",
        date_time: pastDate,
        ticket_price: 40,
        seats_available: 20
      });
    pastEvent = pastRes.body.event;
  });

  afterAll(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  test("POST /api/events/:id/book books tickets, calculates total price, and decreases seats", async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.statusCode).toBe(201);
    expect(res.body.booking).toMatchObject({
      id: expect.any(Number),
      event_id: upcomingEvent.id,
      tickets: 3,
      total_price: 240,
      status: "confirmed"
    });
    expect(res.body.booking.booking_date).toBeDefined();

    const listRes = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(listRes.body.events[0].seats_available).toBe(7);
  });

  test("POST /api/events/:id/book rejects invalid ticket counts without changing seats", async () => {
    const zeroRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 0 });
    expect(zeroRes.statusCode).toBe(400);

    const decimalRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1.5 });
    expect(decimalRes.statusCode).toBe(400);

    const overRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 50 });
    expect(overRes.statusCode).toBe(400);

    const listRes = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(listRes.body.events[0].seats_available).toBe(10);
  });

  test("POST /api/events/:id/book rejects booking past events", async () => {
    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/already passed|past/i);
  });

  test("POST /api/events/:id/add-seats allows admin to add seats and rejects regular user", async () => {
    const forbiddenRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 25 });
    expect(forbiddenRes.statusCode).toBe(403);

    const addRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 25 });
    expect(addRes.statusCode).toBe(200);
    expect(addRes.body.event.seats_available).toBe(35);
  });

  test("GET /api/bookings/me returns only logged-in user's bookings", async () => {
    await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${otherUserToken}`)
      .send({ tickets: 1 });

    const myRes = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(myRes.statusCode).toBe(200);
    expect(myRes.body.bookings).toHaveLength(1);
    expect(myRes.body.bookings[0].tickets).toBe(2);
    expect(myRes.body.bookings[0].event_name).toBe("Symphony Night");
  });

  test("POST /api/bookings/:id/cancel cancels booking, restores seats, prevents double cancel and unauthorized cancel", async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.booking.id;

    const otherCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${otherUserToken}`);
    expect(otherCancelRes.statusCode).toBe(403);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.booking.status).toBe("cancelled");

    const listRes = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(listRes.body.events[0].seats_available).toBe(10);

    const doubleCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(doubleCancelRes.statusCode).toBe(400);
    expect(doubleCancelRes.body.error).toMatch(/already cancelled/i);
  });

  test("POST /api/bookings/:id/cancel rejects cancelling after event has started", async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    await request(app)
      .put(`/api/events/${upcomingEvent.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ date_time: pastDate });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(cancelRes.statusCode).toBe(400);
    expect(cancelRes.body.error).toMatch(/already started/i);
  });
});
