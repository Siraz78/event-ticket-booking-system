const express = require("express");
const { authenticate, requireAdmin } = require("../middleware/authMiddleware");
const {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent
} = require("../controllers/eventController");

const router = express.Router();

router.use(authenticate);

router.get("/", getUpcomingEvents);
router.get("/search", searchEvents);
router.post("/", requireAdmin, createEvent);
router.put("/:id", requireAdmin, updateEvent);
router.delete("/:id", requireAdmin, deleteEvent);

module.exports = router;
