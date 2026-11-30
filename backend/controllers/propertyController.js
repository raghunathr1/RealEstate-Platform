
const Property = require("../models/Property");
const createImageKitClient = require("../config/imagekit");
const path = require("path");


// ==================================================
// 1. CREATE NEW PROPERTY
// ==================================================

const createProperty = async (req, res) => {
    let imagekit;
    const uploadedFileIds = [];

    try {
        const {
            title,
            description,
            price,
            propertyType,
            listingType,
            location,
            area,
            areaUnit,
            bedrooms,
            bathrooms
        } = req.body;

        // Validate required fields
        if (
            !title?.trim() ||
            !description?.trim() ||
            price === undefined ||
            !propertyType ||
            !location?.trim() ||
            area === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required property details."
            });
        }

        // Validate numeric values
        if (
            !Number.isFinite(Number(price)) ||
            !Number.isFinite(Number(area))
        ) {
            return res.status(400).json({
                success: false,
                message: "Price and area must be valid numbers."
            });
        }

        // Get images uploaded through Multer
        const files = req.files || [];

        if (files.length > 4) {
            return res.status(400).json({
                success: false,
                message: "Maximum 4 images are allowed."
            });
        }

        // Initialize ImageKit client
        imagekit = await createImageKitClient();

        // Import ImageKit file helper
        const { toFile } = await import("@imagekit/nodejs");

        const imageUrls = [];

        // Upload images to ImageKit
        for (const [index, file] of files.entries()) {

            const extension =
                path.extname(file.originalname) || ".jpg";

            const fileName =
                `property-${Date.now()}-${index}${extension}`;

            const uploadResponse = await imagekit.files.upload({
                file: await toFile(file.buffer, fileName),
                fileName: fileName,
                folder: "/realestate/properties"
            });

            // Store ImageKit URL
            imageUrls.push(uploadResponse.url);

            // Store ImageKit file ID
            if (uploadResponse.fileId) {
                uploadedFileIds.push(uploadResponse.fileId);
            }
        }

        // Save property in MongoDB
        const property = await Property.create({
            title,
            description,
            price: Number(price),
            propertyType,
            listingType: listingType || "sale",
            location,
            area: Number(area),
            areaUnit: areaUnit || "sqft",
            bedrooms: bedrooms === undefined ? 0 : Number(bedrooms),
            bathrooms: bathrooms === undefined ? 0 : Number(bathrooms),

            // Image information
            images: imageUrls,
            imageFileIds: uploadedFileIds,

            // Logged-in user becomes property owner
            owner: req.user.id
        });

        return res.status(201).json({
            success: true,
            message: "Property created successfully",
            property
        });

    } catch (error) {

        console.error("Create Property Error:", error);

        // Delete uploaded ImageKit files
        // if property creation fails
        if (imagekit && uploadedFileIds.length > 0) {
            await Promise.allSettled(
                uploadedFileIds.map((fileId) =>
                    imagekit.files.delete(fileId)
                )
            );
        }

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while creating property."
        });
    }
};


// ==================================================
// 2. GET ALL PROPERTIES WITH FILTERS
// ==================================================

const getAllProperties = async (req, res) => {

    try {
        const {
            minPrice,
            maxPrice,
            propertyType,
            location,
            minArea,
            maxArea
        } = req.query;

        // Show only available properties
        const filter = {
            status: "available"
        };

        // Allowed property types
        const allowedTypes = [
            "apartment",
            "house",
            "villa",
            "plot",
            "commercial"
        ];

        // Validate property type
        if (
            propertyType &&
            !allowedTypes.includes(propertyType)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid property type."
            });
        }

        if (propertyType) {
            filter.propertyType = propertyType;
        }

        // Convert query values into numbers
        const parseNumber = (value) => {

            if (value === undefined) {
                return null;
            }

            const number = Number(value);

            return Number.isFinite(number) && number >= 0
                ? number
                : NaN;
        };

        const minP = parseNumber(minPrice);
        const maxP = parseNumber(maxPrice);
        const minA = parseNumber(minArea);
        const maxA = parseNumber(maxArea);

        // Validate filters
        if (
            [minP, maxP, minA, maxA].some(Number.isNaN)
        ) {
            return res.status(400).json({
                success: false,
                message: "Price and area filters must be valid non-negative numbers."
            });
        }

        if (
            (minP !== null && maxP !== null && minP > maxP) ||
            (minA !== null && maxA !== null && minA > maxA)
        ) {
            return res.status(400).json({
                success: false,
                message: "Minimum value cannot be greater than maximum value."
            });
        }

        // Price filter
        const priceFilter = {};

        if (minP !== null) {
            priceFilter.$gte = minP;
        }

        if (maxP !== null) {
            priceFilter.$lte = maxP;
        }

        if (Object.keys(priceFilter).length > 0) {
            filter.price = priceFilter;
        }

        // Area filter
        const areaFilter = {};

        if (minA !== null) {
            areaFilter.$gte = minA;
        }

        if (maxA !== null) {
            areaFilter.$lte = maxA;
        }

        if (Object.keys(areaFilter).length > 0) {
            filter.area = areaFilter;
        }

        // Location filter
        // Case-insensitive search
        if (location && location.trim()) {

            const escapedLocation = location.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.location = {
                $regex: escapedLocation,
                $options: "i"
            };
        }

        // Fetch properties from MongoDB
        const properties = await Property.find(filter)
            .populate("owner", "name")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: properties.length,
            message: "Properties fetched successfully",
            properties
        });

    } catch (error) {

        console.error("Get Properties Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching properties."
        });
    }
};


const updateProperty = async (req, res) => {
    let imagekit;
    const newUploadedFileIds = [];
    let databaseUpdated = false;

    try {
        const { id } = req.params;

        // Find property owned by logged-in user only
        const property = await Property.findOne({
            _id: id,
            owner: req.user.id
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found or you do not have permission to update it."
            });
        }

        // Allowed fields that user can update
        const allowedFields = [
            "title",
            "description",
            "price",
            "propertyType",
            "listingType",
            "location",
            "area",
            "areaUnit",
            "bedrooms",
            "bathrooms",
            "status"
        ];

        const updates = {};

        // Pick only allowed fields
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        // Validate numeric fields
        const numericFields = [
            "price",
            "area",
            "bedrooms",
            "bathrooms"
        ];

        for (const field of numericFields) {
            if (updates[field] !== undefined) {

                if (String(updates[field]).trim() === "") {
                    return res.status(400).json({
                        success: false,
                        message: `${field} must be a valid number.`
                    });
                }

                const number = Number(updates[field]);

                if (
                    !Number.isFinite(number) ||
                    number < 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message: `${field} must be a valid non-negative number.`
                    });
                }

                updates[field] = number;
            }
        }

        const files = req.files || [];

        if (files.length > 4) {
            return res.status(400).json({
                success: false,
                message: "Maximum 4 images are allowed."
            });
        }

        if (
            Object.keys(updates).length === 0 &&
            files.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide property details or new images to update."
            });
        }

        // Get previous ImageKit file IDs
        const previousImageFileIds = [
            ...(property.imageFileIds || [])
        ];

        // Apply text and numeric updates
        property.set(updates);

        // Upload new images only when files are provided
        if (files.length > 0) {

            imagekit = await createImageKitClient();

            const { toFile } = await import("@imagekit/nodejs");

            const newImageUrls = [];

            for (const [index, file] of files.entries()) {

                const extension =
                    path.extname(file.originalname) || ".jpg";

                const fileName =
                    `property-${Date.now()}-${index}${extension}`;

                const uploadResponse = await imagekit.files.upload({
                    file: await toFile(file.buffer, fileName),
                    fileName: fileName,
                    folder: "/realestate/properties"
                });

                newImageUrls.push(uploadResponse.url);

                if (uploadResponse.fileId) {
                    newUploadedFileIds.push(uploadResponse.fileId);
                }
            }

            // New images replace the previous gallery
            property.images = newImageUrls;
            property.imageFileIds = newUploadedFileIds;
        }

        // Save updated property in MongoDB
        await property.save();

        databaseUpdated = true;

        // Delete old ImageKit images after successful DB update
        if (files.length > 0 && previousImageFileIds.length > 0) {

            const deletionResults = await Promise.allSettled(
                previousImageFileIds.map((fileId) =>
                    imagekit.files.delete(fileId)
                )
            );

            const failedDeletions = deletionResults.filter(
                (result) => result.status === "rejected"
            ).length;

            if (failedDeletions > 0) {
                console.error(
                    `${failedDeletions} old ImageKit image(s) could not be deleted.`
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Property updated successfully",
            property
        });

    } catch (error) {

        console.error("Update Property Error:", error);

        // Clean up new images if MongoDB update failed
        if (
            !databaseUpdated &&
            imagekit &&
            newUploadedFileIds.length > 0
        ) {
            await Promise.allSettled(
                newUploadedFileIds.map((fileId) =>
                    imagekit.files.delete(fileId)
                )
            );
        }

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while updating property."
        });
    }
};

 // ==================================================
 // 4. DELETE PROPERTY
 // ==================================================

const deleteProperty = async (req, res) => {
    try {
        const { id } = req.params;

        // Find and delete only the logged-in user's property
        const property = await Property.findOneAndDelete({
            _id: id,
            owner: req.user.id
        });

        // Property not found or belongs to another user
        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found or you do not have permission to delete it."
            });
        }

        // Get ImageKit file IDs
        const fileIds = [
            ...new Set(property.imageFileIds || [])
        ].filter(Boolean);

        let imageCleanupFailed = 0;

        // Delete images from ImageKit
        if (fileIds.length > 0) {
            try {
                const imagekit = await createImageKitClient();

                const results = await Promise.allSettled(
                    fileIds.map((fileId) =>
                        imagekit.files.delete(fileId)
                    )
                );

                imageCleanupFailed = results.filter(
                    (result) => result.status === "rejected"
                ).length;

                if (imageCleanupFailed > 0) {
                    console.error(
                        `${imageCleanupFailed} ImageKit image(s) could not be deleted.`
                    );
                }

            } catch (imageError) {
                imageCleanupFailed = fileIds.length;

                console.error(
                    "ImageKit Cleanup Error:",
                    imageError.message
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Property deleted successfully",
            imageCleanup: {
                totalImages: fileIds.length,
                failedDeletions: imageCleanupFailed
            }
        });

    } catch (error) {
        console.error("Delete Property Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while deleting property."
        });
    }
};


// ==================================================
// GET SINGLE PROPERTY BY ID
// ==================================================

const getPropertyById = async (req, res) => {
    try {
        const { id } = req.params;

        const property = await Property.findById(id)
            .populate("owner", "name");

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Property fetched successfully",
            property
        });

    } catch (error) {
        console.error("Get Single Property Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while fetching property."
        });
    }
};


// ========================================
// GET MY PROPERTIES
// ========================================

const getMyProperties = async (req, res) => {
    try {
        // Get only properties owned by logged-in user
        const properties = await Property.find({
            owner: req.user.id
        })
            .populate("owner", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: properties.length,
            message: "My properties fetched successfully.",
            properties
        });

    } catch (error) {
        console.error("Get My Properties Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching your properties."
        });
    }
};

module.exports = {
    createProperty,
    getAllProperties,
    getPropertyById,
    updateProperty,
    deleteProperty,
    getMyProperties
};