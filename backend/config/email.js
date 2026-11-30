
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },

    tls: {
        minVersion: "TLSv1.2",
        servername: "smtp-relay.brevo.com"
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
});

module.exports = transporter;
