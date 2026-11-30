
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    forgotPassword,
    resetPassword
} = require("../controllers/authController");

// Register new user
router.post("/register", registerUser);

// Login existing user
router.post("/login", loginUser);

// Forgot password - send reset email
router.post("/forgot-password", forgotPassword);

// Reset password using token
router.post("/reset-password/:token", resetPassword);

module.exports = router;
