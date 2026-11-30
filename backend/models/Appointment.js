
const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
    {
        // Property jiske liye viewing book ki gayi hai
        property: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Property",
            required: true
        },

        // Logged-in user ki ID
        // Guest booking ke case mein null rahegi
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Guest user ki details
        guestName: {
            type: String,
            trim: true
        },

        guestEmail: {
            type: String,
            lowercase: true,
            trim: true
        },

        guestPhone: {
            type: String,
            trim: true
        },

        // Property visit karne ki date aur time
        appointmentDate: {
            type: Date,
            required: [true, "Appointment date is required"]
        },

        // User ka optional message
        message: {
            type: String,
            default: ""
        },

        // Appointment ki current status
        status: {
            type: String,
            enum: ["pending", "confirmed", "cancelled"],
            default: "pending"
        }
    },
    {
        timestamps: true
    }
);

const Appointment = mongoose.model(
    "Appointment",
    appointmentSchema
);

module.exports = Appointment;
