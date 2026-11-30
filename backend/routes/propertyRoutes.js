
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    createProperty,
    getAllProperties,
    getPropertyById,
    updateProperty,
    deleteProperty,
    getMyProperties
} = require("../controllers/propertyController");

// Handle property image upload errors
const handlePropertyImages = (req, res, next) => {
    upload.array("images", 4)(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next();
    });
};

// GET all properties
router.get("/", getAllProperties);

// GET logged-in user's properties
router.get("/my", protect, getMyProperties);

// GET single property
router.get("/:id", getPropertyById);

// CREATE property
router.post(
    "/",
    protect,
    handlePropertyImages,
    createProperty
);

// UPDATE property
router.put(
    "/:id",
    protect,
    handlePropertyImages,
    updateProperty
);

// DELETE property
router.delete("/:id", protect, deleteProperty);

module.exports = router;
