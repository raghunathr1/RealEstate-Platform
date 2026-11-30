const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
    {
        property: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Property",
            required: true
        },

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

        appointmentDate: {
            type: Date,
            required: [true, "Appointment date is required"]
        },

        message: {
            type: String,
            default: ""
        },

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
