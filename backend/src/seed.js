require("dotenv").config();
const { getDatabase, closeDatabase } = require("./config/database");

const db = getDatabase();

const sampleEvents = [
  {
    event_code: "EVT-101",
    name: "Indie Echoes Live Concert",
    venue: "Skyline Amphitheatre",
    category: "concert",
    date_time: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    ticket_price: 55,
    seats_available: 120
  },
  {
    event_code: "EVT-102",
    name: "Modern Web Summit 2027",
    venue: "Metro Convention Center",
    category: "conference",
    date_time: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
    ticket_price: 149,
    seats_available: 250
  },
  {
    event_code: "EVT-103",
    name: "City Derby Football Finals",
    venue: "National Arena",
    category: "sports",
    date_time: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString(),
    ticket_price: 85,
    seats_available: 400
  },
  {
    event_code: "EVT-104",
    name: "The Midnight Playwright",
    venue: "Royal Lyric Theatre",
    category: "theatre",
    date_time: new Date(Date.now() + 24 * 24 * 60 * 60 * 1000).toISOString(),
    ticket_price: 65,
    seats_available: 75
  }
];

const insert = db.prepare(
  `INSERT OR IGNORE INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
   VALUES (?, ?, ?, ?, ?, ?, ?)`
);

for (const item of sampleEvents) {
  insert.run(
    item.event_code,
    item.name,
    item.venue,
    item.category,
    item.date_time,
    item.ticket_price,
    item.seats_available
  );
}

console.log("Sample events seeded.");
closeDatabase();
