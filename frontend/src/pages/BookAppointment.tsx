
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./BookAppointment.css";

interface Property {
    _id: string;
    title: string;
    price: number;
    location: string;
    images: string[];
    status: string;
    owner: {
        _id: string;
        name: string;
    };
}

interface PropertyResponse {
    success: boolean;
    property: Property;
}

const BookAppointment = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();

    const [property, setProperty] = useState<Property | null>(null);

    const [guestName, setGuestName] = useState("");
    const [guestEmail, setGuestEmail] = useState("");
    const [guestPhone, setGuestPhone] = useState("");

    const [appointmentDate, setAppointmentDate] = useState("");
    const [message, setMessage] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Property details fetch karna
    useEffect(() => {
        const fetchProperty = async () => {
            try {
                const response = await api.get<PropertyResponse>(
                    `/properties/${id}`
                );

                setProperty(response.data.property);

            } catch (error) {
                if (axios.isAxiosError(error)) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load property."
                    );
                } else {
                    setError("Something went wrong.");
                }
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchProperty();
        }
    }, [id]);

    // Appointment booking
    const handleBooking = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            if (!property) {
                setError("Property details are not available.");
                return;
            }

            // Local date ko ISO UTC format mein convert karna
            const selectedDate = new Date(appointmentDate);

            if (selectedDate <= new Date()) {
                setError("Please select a future appointment date.");
                return;
            }

            const bookingData = {
                propertyId: property._id,
                appointmentDate: selectedDate.toISOString(),
                message
            };

            if (isAuthenticated) {
                // Logged-in user booking
                await api.post("/appointments", bookingData);
            } else {
                // Guest booking
                await api.post("/appointments/guest", {
                    ...bookingData,
                    guestName,
                    guestEmail,
                    guestPhone
                });
            }

            setSuccess("Appointment booked successfully!");

            setAppointmentDate("");
            setMessage("");

            if (!isAuthenticated) {
                setGuestName("");
                setGuestEmail("");
                setGuestPhone("");
            }

        } catch (error) {
            if (axios.isAxiosError(error)) {
                setError(
                    error.response?.data?.message ||
                    "Unable to book appointment."
                );
            } else {
                setError("Something went wrong.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div className="booking-loading">Loading property...</div>;
    }

    if (!property) {
        return (
            <div className="booking-error-page">
                <p>{error || "Property not found."}</p>
                <Link to="/properties">Back to Properties</Link>
            </div>
        );
    }

    const isOwner =
        isAuthenticated &&
        property.owner?._id === (user?.id || user?._id);

    return (
        <div className="booking-page">

            <div className="booking-container">

                <Link to="/properties" className="booking-back-link">
                    ← Back to Properties
                </Link>

                <h1>Book a Property Viewing</h1>
                <p className="booking-subtitle">
                    Schedule a visit and explore this property.
                </p>

                {/* Property information */}
                <div className="booking-property-card">

                    {property.images?.length > 0 ? (
                        <img
                            src={property.images[0]}
                            alt={property.title}
                        />
                    ) : (
                        <div className="booking-no-image">
                            No Property Image
                        </div>
                    )}

                    <div className="booking-property-info">
                        <h2>{property.title}</h2>
                        <p>{property.location}</p>

                        <strong>
                            ₹{property.price.toLocaleString("en-IN")}
                        </strong>
                    </div>

                </div>

                {isOwner ? (
                    <div className="booking-error">
                        You cannot book an appointment for your own property.
                    </div>
                ) : property.status !== "available" ? (
                    <div className="booking-error">
                        This property is not currently available for booking.
                    </div>
                ) : (
                    <form
                        className="booking-form"
                        onSubmit={handleBooking}
                    >

                        <h2>Appointment Details</h2>

                        {!isAuthenticated && (
                            <>
                                <div className="booking-field">
                                    <label htmlFor="guestName">
                                        Full Name
                                    </label>

                                    <input
                                        id="guestName"
                                        type="text"
                                        value={guestName}
                                        onChange={(e) =>
                                            setGuestName(e.target.value)
                                        }
                                        placeholder="Enter your full name"
                                        required
                                    />
                                </div>

                                <div className="booking-field">
                                    <label htmlFor="guestEmail">
                                        Email Address
                                    </label>

                                    <input
                                        id="guestEmail"
                                        type="email"
                                        value={guestEmail}
                                        onChange={(e) =>
                                            setGuestEmail(e.target.value)
                                        }
                                        placeholder="Enter your email"
                                        required
                                    />
                                </div>

                                <div className="booking-field">
                                    <label htmlFor="guestPhone">
                                        Phone Number
                                    </label>

                                    <input
                                        id="guestPhone"
                                        type="tel"
                                        value={guestPhone}
                                        onChange={(e) =>
                                            setGuestPhone(e.target.value)
                                        }
                                        placeholder="Enter your phone number"
                                        required
                                    />
                                </div>
                            </>
                        )}

                        {isAuthenticated && (
                            <div className="booking-user-info">
                                Booking as: <strong>{user?.name}</strong>
                                <p>{user?.email}</p>
                            </div>
                        )}

                        <div className="booking-field">
                            <label htmlFor="appointmentDate">
                                Appointment Date and Time
                            </label>

                            <input
                                id="appointmentDate"
                                type="datetime-local"
                                value={appointmentDate}
                                onChange={(e) =>
                                    setAppointmentDate(e.target.value)
                                }
                                min={new Date(
                                    Date.now() - new Date().getTimezoneOffset() * 60000
                                ).toISOString().slice(0, 16)}
                                required
                            />
                        </div>

                        <div className="booking-field">
                            <label htmlFor="message">
                                Message (Optional)
                            </label>

                            <textarea
                                id="message"
                                value={message}
                                onChange={(e) =>
                                    setMessage(e.target.value)
                                }
                                placeholder="Any additional information..."
                                rows={4}
                            />
                        </div>

                        {error && (
                            <p className="booking-error">{error}</p>
                        )}

                        {success && (
                            <div className="booking-success">
                                <p>{success}</p>

                                {isAuthenticated ? (
                                    <button
                                        type="button"
                                        onClick={() => navigate("/dashboard")}
                                    >
                                        View My Dashboard
                                    </button>
                                ) : (
                                    <Link to="/properties">
                                        Explore More Properties
                                    </Link>
                                )}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="booking-submit"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Booking..."
                                : "Book Appointment"}
                        </button>

                    </form>
                )}

            </div>

        </div>
    );
};

export default BookAppointment;
