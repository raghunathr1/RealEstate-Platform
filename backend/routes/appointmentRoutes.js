
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    bookGuestAppointment,
    bookUserAppointment,
    cancelAppointment,
    getMyAppointments,
    getReceivedAppointments,
    confirmAppointment,
    cancelReceivedAppointment
} = require("../controllers/appointmentController");

// Guest Booking
router.post("/guest", bookGuestAppointment);

// Get logged-in user's appointments
router.get("/my", protect, getMyAppointments);

// Get appointments received on logged-in user's properties
router.get("/received", protect, getReceivedAppointments);

// Logged-in User Booking
router.post("/", protect, bookUserAppointment);

// Customer cancels their own appointment
router.patch("/:id/cancel", protect, cancelAppointment);

// Owner accepts an appointment
router.patch("/:id/confirm", protect, confirmAppointment);

// Owner cancels an appointment received for their property
router.patch("/:id/owner-cancel", protect, cancelReceivedAppointment);

module.exports = router;
