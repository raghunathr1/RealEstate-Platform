
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const transporter = require("../config/email");

// ============================================
// 1. Generate JWT Token
// ============================================

const generateToken = (userId) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

// ============================================
// 2. Register User
// ============================================

const registerUser = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Create user
        // Password will be hashed by User model
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            password
        });

        const token = generateToken(user._id);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error during registration"
        });
    }
};

// ============================================
// 3. Login User
// ============================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Compare entered password with hashed password
        const isPasswordCorrect = await user.comparePassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during login"
        });
    }
};

// ============================================
// 4. Forgot Password
// ============================================

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({
            email: normalizedEmail
        });

        const successMessage =
            "If this email is registered, a password reset link will be sent.";

        // Do not reveal whether email exists
        if (!user) {
            return res.status(200).json({
                success: true,
                message: successMessage
            });
        }

        // Generate secure reset token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Save hashed token in database
        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Expiry: 15 minutes
        user.resetPasswordExpires = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await user.save();

        // Check email configuration
        if (!process.env.EMAIL_FROM || !process.env.FRONTEND_URL) {
            throw new Error("Email configuration is missing in .env");
        }

        // Create reset URL
        const resetURL =
            `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        // Send email through Brevo
        try {
            await transporter.sendMail({
                from: {
                    name: "RealEstate Platform",
                    address: process.env.EMAIL_FROM
                },

                to: user.email,

                subject: "Reset Your RealEstate Password",

                html: `
                    <div style="
                        font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: auto;
                        padding: 25px;
                        background: #f8fafc;
                        border-radius: 10px;
                    ">

                        <h2 style="color: #1e293b;">
                            Password Reset Request
                        </h2>

                        <p>Hello ${user.name},</p>

                        <p>
                            We received a request to reset your
                            RealEstate Platform account password.
                        </p>

                        <p>
                            Click the button below to create
                            a new password.
                        </p>

                        <a
                            href="${resetURL}"
                            style="
                                display: inline-block;
                                padding: 12px 24px;
                                background: #2563eb;
                                color: white;
                                text-decoration: none;
                                border-radius: 6px;
                            "
                        >
                            Reset Password
                        </a>

                        <p style="margin-top: 25px;">
                            This link will expire in 15 minutes.
                        </p>

                        <p>
                            If you did not request this,
                            please ignore this email.
                        </p>

                        <p>
                            Thank you,<br/>
                            RealEstate Platform Team
                        </p>

                    </div>
                `
            });

        } catch (emailError) {
            // Clear reset token if email fails
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;

            await user.save();

            throw emailError;
        }

        return res.status(200).json({
            success: true,
            message: successMessage
        });

    } catch (error) {
        console.error("Forgot Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send password reset email"
        });
    }
};

// ============================================
// 5. Reset Password
// ============================================

const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: "Token and new password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        // Hash received reset token
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find user with valid, unexpired token
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: {
                $gt: new Date()
            }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Reset link is invalid or expired"
            });
        }

        // Update password
        // User model automatically hashes it
        user.password = password;

        // Remove reset token after use
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successful. Please login."
        });

    } catch (error) {
        console.error("Reset Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while resetting password"
        });
    }
};

// ============================================
// 6. Export Controllers
// ============================================

module.exports = {
    registerUser,
    loginUser,
    forgotPassword,
    resetPassword
};
