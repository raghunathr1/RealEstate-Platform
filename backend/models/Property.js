
const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        propertyType: {
            type: String,
            enum: [
                "apartment",
                "house",
                "villa",
                "plot",
                "commercial"
            ],
            required: true
        },

        listingType: {
            type: String,
            enum: ["sale", "rent"],
            default: "sale"
        },

        location: {
            type: String,
            required: true,
            trim: true
        },

        area: {
            type: Number,
            required: true,
            min: 0
        },

        areaUnit: {
            type: String,
            enum: ["sqft", "sqm", "acre"],
            default: "sqft"
        },

        bedrooms: {
            type: Number,
            default: 0
        },

        bathrooms: {
            type: Number,
            default: 0
        },

        // Image URLs from ImageKit
        images: {
            type: [String],
            validate: {
                validator: function (images) {
                    return images.length <= 4;
                },
                message: "Maximum 4 images are allowed."
            }
        },

        // ImageKit file IDs for deletion
        imageFileIds: {
            type: [String],
            default: []
        },

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        status: {
            type: String,
            enum: ["available", "sold", "rented"],
            default: "available"
        }
    },
    {
        timestamps: true
    }
);

const Property = mongoose.model("Property", propertySchema);

module.exports = Property;
