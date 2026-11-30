
const Appointment = require("../models/Appointment");
const Property = require("../models/Property");

// ========================================
// COMMON APPOINTMENT VALIDATION
// ========================================

const validateAppointment = async (propertyId, appointmentDate) => {
    if (!propertyId || !appointmentDate) {
        return {
            error: "Property ID and appointment date are required."
        };
    }

    const date = new Date(appointmentDate);

    if (Number.isNaN(date.getTime())) {
        return {
            error: "Please provide a valid appointment date."
        };
    }

    if (date <= new Date()) {
        return {
            error: "Appointment date must be in the future."
        };
    }

    const property = await Property.findById(propertyId);

    if (!property) {
        return {
            error: "Property not found."
        };
    }

    if (property.status !== "available") {
        return {
            error: "This property is not available for viewing."
        };
    }

    return { property, date };
};


// ========================================
// 1. BOOK APPOINTMENT AS GUEST
// ========================================

const bookGuestAppointment = async (req, res) => {
    try {
        const {
            propertyId,
            guestName,
            guestEmail,
            guestPhone,
            appointmentDate,
            message
        } = req.body;

        if (
            !guestName?.trim() ||
            !guestEmail?.trim() ||
            !guestPhone?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Guest name, email and phone are required."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(guestEmail.trim())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        const validation = await validateAppointment(
            propertyId,
            appointmentDate
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const appointment = await Appointment.create({
            property: validation.property._id,
            user: null,
            guestName: guestName.trim(),
            guestEmail: guestEmail.trim().toLowerCase(),
            guestPhone: guestPhone.trim(),
            appointmentDate: validation.date,
            message: message?.trim() || "",
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Guest appointment booked successfully.",
            appointment
        });

    } catch (error) {
        console.error("Guest Booking Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while booking appointment."
        });
    }
};


// ========================================
// 2. BOOK APPOINTMENT AS LOGGED-IN USER
// ========================================

const bookUserAppointment = async (req, res) => {
    try {
        const {
            propertyId,
            appointmentDate,
            message
        } = req.body;

        const validation = await validateAppointment(
            propertyId,
            appointmentDate
        );

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        if (validation.property.owner.toString() === req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You cannot book a viewing for your own property."
            });
        }

        const appointment = await Appointment.create({
            property: validation.property._id,
            user: req.user.id,
            appointmentDate: validation.date,
            message: message?.trim() || "",
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Appointment booked successfully.",
            appointment
        });

    } catch (error) {
        console.error("User Booking Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while booking appointment."
        });
    }
};


// ========================================
// 3. CUSTOMER CANCEL APPOINTMENT
// ========================================

const cancelAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const appointment = await Appointment.findOne({
            _id: id,
            user: req.user.id
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found or you do not have permission to cancel it."
            });
        }

        if (appointment.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "This appointment is already cancelled."
            });
        }

        if (!["pending", "confirmed"].includes(appointment.status)) {
            return res.status(400).json({
                success: false,
                message: "This appointment cannot be cancelled."
            });
        }

        appointment.status = "cancelled";
        await appointment.save();

        return res.status(200).json({
            success: true,
            message: "Appointment cancelled successfully.",
            appointment
        });

    } catch (error) {
        console.error("Cancel Appointment Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while cancelling appointment."
        });
    }
};


// ========================================
// 4. GET MY APPOINTMENTS
// ========================================

const getMyAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({
            user: req.user.id
        })
            .populate(
                "property",
                "title price location images status"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: appointments.length,
            message: "My appointments fetched successfully.",
            appointments
        });

    } catch (error) {
        console.error("Get My Appointments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching appointments."
        });
    }
};


// ========================================
// 5. GET APPOINTMENTS RECEIVED BY OWNER
// ========================================

const getReceivedAppointments = async (req, res) => {
    try {
        const properties = await Property.find({
            owner: req.user.id
        }).select("_id");

        const propertyIds = properties.map(
            (property) => property._id
        );

        const appointments = await Appointment.find({
            property: { $in: propertyIds }
        })
            .populate("property", "title location price")
            .populate("user", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: appointments.length,
            appointments
        });

    } catch (error) {
        console.error("Get Received Appointments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch received appointments."
        });
    }
};


// ========================================
// 6. OWNER CONFIRM APPOINTMENT
// ========================================

const confirmAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found."
            });
        }

        // Check whether logged-in user owns this property
        const property = await Property.findOne({
            _id: appointment.property,
            owner: req.user.id
        });

        if (!property) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to confirm this appointment."
            });
        }

        if (appointment.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending appointments can be confirmed."
            });
        }

        appointment.status = "confirmed";
        await appointment.save();

        return res.status(200).json({
            success: true,
            message: "Appointment confirmed successfully.",
            appointment
        });

    } catch (error) {
        console.error("Confirm Appointment Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while confirming appointment."
        });
    }
};


// ========================================
// 7. OWNER CANCEL APPOINTMENT
// ========================================

const cancelReceivedAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found."
            });
        }

        // Check whether logged-in user owns this property
        const property = await Property.findOne({
            _id: appointment.property,
            owner: req.user.id
        });

        if (!property) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to cancel this appointment."
            });
        }

        if (appointment.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending appointments can be cancelled by the owner."
            });
        }

        appointment.status = "cancelled";
        await appointment.save();

        return res.status(200).json({
            success: true,
            message: "Appointment cancelled by property owner.",
            appointment
        });

    } catch (error) {
        console.error("Owner Cancel Appointment Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while cancelling appointment."
        });
    }
};


// ========================================
// EXPORT ALL CONTROLLERS
// ========================================

module.exports = {
    bookGuestAppointment,
    bookUserAppointment,
    cancelAppointment,
    getMyAppointments,
    getReceivedAppointments,
    confirmAppointment,
    cancelReceivedAppointment
};
