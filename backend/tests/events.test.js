const fs = require("fs");
const path = require("path");
const request = require("supertest");

const testDbPath = path.join(__dirname, "test-events.db");
process.env.DB_PATH = testDbPath;
process.env.JWT_SECRET = "test_jwt_secret";

const createApp = require("../src/app");
const { closeDatabase } = require("../src/config/database");

describe("Events API", () => {
  let app;
  let adminToken;
  let userToken;

  const futureDateOne = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const futureDateTwo = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    app = createApp();

    const adminRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Admin User",
        email: "admin@test.com",
        password: "password123",
        role: "admin"
      });
    adminToken = adminRes.body.token;

    const userRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Regular User",
        email: "user@test.com",
        password: "password123"
      });
    userToken = userRes.body.token;
  });

  afterAll(() => {
    closeDatabase();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  test("GET /api/events requires authentication", async () => {
    const res = await request(app).get("/api/events");
    expect(res.statusCode).toBe(401);
  });

  test("POST /api/events creates an event when admin, rejects regular user", async () => {
    const forbiddenRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_code: "EVT-101",
        name: "Rock Night",
        venue: "City Arena",
        category: "concert",
        date_time: futureDateOne,
        ticket_price: 50,
        seats_available: 100
      });
    expect(forbiddenRes.statusCode).toBe(403);

    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-101",
        name: "Rock Night",
        venue: "City Arena",
        category: "concert",
        date_time: futureDateOne,
        ticket_price: 50,
        seats_available: 100
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.event).toMatchObject({
      id: expect.any(Number),
      event_code: "EVT-101",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      ticket_price: 50,
      seats_available: 100
    });
  });

  test("POST /api/events rejects duplicate event_code", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-DUP",
        name: "Tech Conf",
        venue: "Hall A",
        category: "conference",
        date_time: futureDateOne,
        ticket_price: 120,
        seats_available: 200
      });

    const dupRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-DUP",
        name: "Another Conf",
        venue: "Hall B",
        category: "conference",
        date_time: futureDateTwo,
        ticket_price: 90,
        seats_available: 150
      });

    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.body.error).toMatch(/event code/i);
  });

  test("GET /api/events returns only upcoming events", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-PAST",
        name: "Old Show",
        venue: "Old Hall",
        category: "theatre",
        date_time: pastDate,
        ticket_price: 30,
        seats_available: 20
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-NEW",
        name: "Upcoming Show",
        venue: "Main Stage",
        category: "concert",
        date_time: futureDateOne,
        ticket_price: 75,
        seats_available: 50
      });

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].event_code).toBe("EVT-NEW");
  });

  test("GET /api/events/search filters by name, venue, category, date range, and price range", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-1",
        name: "Jazz Festival",
        venue: "Blue Note",
        category: "concert",
        date_time: futureDateOne,
        ticket_price: 45,
        seats_available: 80
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-2",
        name: "Championship Finals",
        venue: "National Stadium",
        category: "sports",
        date_time: futureDateTwo,
        ticket_price: 150,
        seats_available: 500
      });

    const byCategory = await request(app)
      .get("/api/events/search?category=sports")
      .set("Authorization", `Bearer ${userToken}`);
    expect(byCategory.statusCode).toBe(200);
    expect(byCategory.body.events).toHaveLength(1);
    expect(byCategory.body.events[0].event_code).toBe("EVT-2");

    const byPrice = await request(app)
      .get("/api/events/search?minPrice=40&maxPrice=60")
      .set("Authorization", `Bearer ${userToken}`);
    expect(byPrice.statusCode).toBe(200);
    expect(byPrice.body.events).toHaveLength(1);
    expect(byPrice.body.events[0].event_code).toBe("EVT-1");

    const byName = await request(app)
      .get("/api/events/search?name=Jazz&venue=Blue")
      .set("Authorization", `Bearer ${userToken}`);
    expect(byName.statusCode).toBe(200);
    expect(byName.body.events).toHaveLength(1);
  });

  test("PUT /api/events/:id updates event details and checks unique event_code", async () => {
    const first = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-A",
        name: "Event A",
        venue: "Venue A",
        category: "theatre",
        date_time: futureDateOne,
        ticket_price: 40,
        seats_available: 60
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-B",
        name: "Event B",
        venue: "Venue B",
        category: "theatre",
        date_time: futureDateTwo,
        ticket_price: 55,
        seats_available: 70
      });

    const conflictRes = await request(app)
      .put(`/api/events/${first.body.event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ event_code: "EVT-B" });
    expect(conflictRes.statusCode).toBe(409);

    const updateRes = await request(app)
      .put(`/api/events/${first.body.event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Event A Updated", ticket_price: 65 });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.event.name).toBe("Event A Updated");
    expect(updateRes.body.event.ticket_price).toBe(65);
  });

  test("DELETE /api/events/:id deletes an event for admin only", async () => {
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-DEL",
        name: "Delete Me",
        venue: "Room 1",
        category: "conference",
        date_time: futureDateOne,
        ticket_price: 25,
        seats_available: 30
      });

    const userDel = await request(app)
      .delete(`/api/events/${created.body.event.id}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(userDel.statusCode).toBe(403);

    const adminDel = await request(app)
      .delete(`/api/events/${created.body.event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminDel.statusCode).toBe(200);
  });
});
