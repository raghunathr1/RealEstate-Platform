const multer = require("multer");

// Store uploaded images temporarily in memory
const storage = multer.memoryStorage();

// Allow only image formats
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG and WEBP images are allowed."));
    }
};

// Multer configuration
const upload = multer({
    storage: storage,

    limits: {
        fileSize: 5 * 1024 * 1024, // Maximum 5 MB per image
        files: 4
    },

    fileFilter: fileFilter
});

module.exports = upload;
