
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

interface Property {
    _id: string;
    title: string;
    price: number;
    location: string;
    propertyType: string;
    listingType: string;
    images: string[];
    status: string;
}

interface AppointmentUser {
    name: string;
    email: string;
    phone?: string;
}

interface Appointment {
    _id: string;
    property: Property | null;
    user?: AppointmentUser | null;
    guestName?: string;
    guestEmail?: string;
    guestPhone?: string;
    appointmentDate: string;
    message?: string;
    status: "pending" | "confirmed" | "cancelled";
    createdAt: string;
}

interface PropertiesResponse {
    success: boolean;
    count: number;
    properties: Property[];
}

interface AppointmentsResponse {
    success: boolean;
    count: number;
    appointments: Appointment[];
}

const Dashboard = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const [properties, setProperties] = useState<Property[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [receivedAppointments, setReceivedAppointments] = useState<Appointment[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [cancelingId, setCancelingId] = useState<string | null>(null);
    const [updatingReceivedId, setUpdatingReceivedId] = useState<string | null>(null);

    // Fetch dashboard data
    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [
                propertyResult,
                appointmentResult,
                receivedResult
            ] = await Promise.all([
                api.get<PropertiesResponse>("/properties/my"),
                api.get<AppointmentsResponse>("/appointments/my"),
                api.get<AppointmentsResponse>("/appointments/received")
            ]);

            setProperties(propertyResult.data.properties || []);
            setAppointments(appointmentResult.data.appointments || []);
            setReceivedAppointments(receivedResult.data.appointments || []);

        } catch (error) {
            if (axios.isAxiosError(error)) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load dashboard data."
                );
            } else {
                setError("Something went wrong.");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    // Customer cancels their own appointment
    const handleCancelAppointment = async (id: string) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this appointment?"
        );

        if (!confirmed) return;

        try {
            setCancelingId(id);

            await api.patch(`/appointments/${id}/cancel`);

            alert("Appointment cancelled successfully!");
            await fetchDashboardData();

        } catch (error) {
            if (axios.isAxiosError(error)) {
                alert(
                    error.response?.data?.message ||
                    "Unable to cancel appointment."
                );
            } else {
                alert("Something went wrong.");
            }
        } finally {
            setCancelingId(null);
        }
    };

    // Owner accepts an appointment
    const handleConfirmReceived = async (id: string) => {
        const confirmed = window.confirm(
            "Are you sure you want to accept this appointment?"
        );

        if (!confirmed) return;

        try {
            setUpdatingReceivedId(id);

            await api.patch(`/appointments/${id}/confirm`);

            alert("Appointment confirmed successfully!");

            await fetchDashboardData();

        } catch (error) {
            if (axios.isAxiosError(error)) {
                alert(
                    error.response?.data?.message ||
                    "Unable to confirm appointment."
                );
            } else {
                alert("Something went wrong.");
            }
        } finally {
            setUpdatingReceivedId(null);
        }
    };

    // Owner cancels a received appointment
    const handleCancelReceived = async (id: string) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        try {
            setUpdatingReceivedId(id);

            await api.patch(`/appointments/${id}/owner-cancel`);

            alert("Appointment cancelled successfully!");

            await fetchDashboardData();

        } catch (error) {
            if (axios.isAxiosError(error)) {
                alert(
                    error.response?.data?.message ||
                    "Unable to cancel appointment."
                );
            } else {
                alert("Something went wrong.");
            }
        } finally {
            setUpdatingReceivedId(null);
        }
    };

    // Logout
    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    // Format date and time
    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    // Customer details
    const getCustomerName = (appointment: Appointment) => {
        return appointment.user?.name || appointment.guestName || "Guest";
    };

    const getCustomerEmail = (appointment: Appointment) => {
        return appointment.user?.email || appointment.guestEmail || "Not provided";
    };

    const getCustomerPhone = (appointment: Appointment) => {
        return appointment.user?.phone || appointment.guestPhone || "Not provided";
    };

    if (loading) {
        return (
            <div className="dashboard-loading">
                Loading dashboard...
            </div>
        );
    }

    return (
        <div className="dashboard-page">

            <header className="dashboard-header">
                <div>
                    <h1>My Dashboard</h1>
                    <p>Welcome, {user?.name || "User"}!</p>
                </div>

                <div className="dashboard-header-actions">
                    <Link to="/properties" className="dashboard-link">
                        Browse Properties
                    </Link>

                    <Link to="/add-property" className="dashboard-button">
                        + Add Property
                    </Link>

                    <button
                        className="dashboard-logout"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                </div>
            </header>

            {error && (
                <div className="dashboard-error">
                    {error}
                    <button onClick={fetchDashboardData}>
                        Try Again
                    </button>
                </div>
            )}

            {/* Summary Cards */}
            <section className="dashboard-stats">

                <div className="dashboard-stat-card">
                    <h3>My Properties</h3>
                    <p>{properties.length}</p>
                </div>

                <div className="dashboard-stat-card">
                    <h3>My Appointments</h3>
                    <p>{appointments.length}</p>
                </div>

                <div className="dashboard-stat-card">
                    <h3>Appointments Received</h3>
                    <p>{receivedAppointments.length}</p>
                </div>

                <div className="dashboard-stat-card">
                    <h3>Pending Received</h3>
                    <p>
                        {receivedAppointments.filter(
                            (item) => item.status === "pending"
                        ).length}
                    </p>
                </div>

            </section>

            {/* My Properties */}
            <section className="dashboard-section">

                <div className="dashboard-section-heading">
                    <h2>My Properties</h2>

                    <Link to="/add-property">
                        Add New Property
                    </Link>
                </div>

                {properties.length === 0 ? (
                    <div className="dashboard-empty">
                        <p>You have not added any properties yet.</p>
                        <Link to="/add-property">
                            Add Your First Property
                        </Link>
                    </div>
                ) : (
                    <div className="dashboard-property-grid">

                        {properties.map((property) => (
                            <div
                                className="dashboard-property-card"
                                key={property._id}
                            >
                                {property.images?.length > 0 ? (
                                    <img
                                        src={property.images[0]}
                                        alt={property.title}
                                    />
                                ) : (
                                    <div className="dashboard-no-image">
                                        No Image
                                    </div>
                                )}

                                <div className="dashboard-property-info">
                                    <h3>{property.title}</h3>
                                    <p>{property.location}</p>

                                    <strong>
                                        ₹{property.price.toLocaleString("en-IN")}
                                    </strong>

                                    <div className="dashboard-property-meta">
                                        <span>{property.propertyType}</span>
                                        <span>{property.listingType}</span>
                                        <span>{property.status}</span>
                                    </div>

                                    <Link
                                        to={`/edit-property/${property._id}`}
                                        className="dashboard-edit-link"
                                    >
                                        Edit Property
                                    </Link>
                                </div>
                            </div>
                        ))}

                    </div>
                )}

            </section>

            {/* My Appointments */}
            <section className="dashboard-section">

                <div className="dashboard-section-heading">
                    <h2>My Appointments</h2>
                </div>

                {appointments.length === 0 ? (
                    <div className="dashboard-empty">
                        <p>You have not booked any appointments yet.</p>
                        <Link to="/properties">
                            Explore Properties
                        </Link>
                    </div>
                ) : (
                    <div className="dashboard-appointments">

                        {appointments.map((appointment) => (
                            <div
                                className="dashboard-appointment-card"
                                key={appointment._id}
                            >
                                <div className="appointment-details">
                                    <h3>
                                        {appointment.property?.title ||
                                            "Property no longer available"}
                                    </h3>

                                    {appointment.property && (
                                        <p>
                                            Location: {appointment.property.location}
                                        </p>
                                    )}

                                    <p>
                                        Appointment Date:{" "}
                                        {formatDate(appointment.appointmentDate)}
                                    </p>

                                    {appointment.message && (
                                        <p>
                                            Message: {appointment.message}
                                        </p>
                                    )}

                                    <span
                                        className={`appointment-status ${appointment.status}`}
                                    >
                                        {appointment.status}
                                    </span>
                                </div>

                                {appointment.status !== "cancelled" && (
                                    <button
                                        className="appointment-cancel-button"
                                        onClick={() =>
                                            handleCancelAppointment(appointment._id)
                                        }
                                        disabled={cancelingId === appointment._id}
                                    >
                                        {cancelingId === appointment._id
                                            ? "Cancelling..."
                                            : "Cancel Appointment"}
                                    </button>
                                )}
                            </div>
                        ))}

                    </div>
                )}

            </section>

            {/* Appointments Received */}
            <section className="dashboard-section">

                <div className="dashboard-section-heading">
                    <h2>Appointments Received</h2>
                </div>

                {receivedAppointments.length === 0 ? (
                    <div className="dashboard-empty">
                        <p>
                            No one has booked an appointment for your properties yet.
                        </p>
                    </div>
                ) : (
                    <div className="dashboard-appointments">

                        {receivedAppointments.map((appointment) => (
                            <div
                                className="dashboard-appointment-card received-appointment-card"
                                key={appointment._id}
                            >
                                <div className="appointment-details">

                                    <h3>
                                        {appointment.property?.title ||
                                            "Property no longer available"}
                                    </h3>

                                    <p>
                                        Location:{" "}
                                        {appointment.property?.location || "Not available"}
                                    </p>

                                    <div className="received-customer-details">
                                        <h4>Customer Details</h4>

                                        <p>
                                            <strong>Name:</strong>{" "}
                                            {getCustomerName(appointment)}
                                        </p>

                                        <p>
                                            <strong>Email:</strong>{" "}
                                            {getCustomerEmail(appointment)}
                                        </p>

                                        <p>
                                            <strong>Phone:</strong>{" "}
                                            {getCustomerPhone(appointment)}
                                        </p>
                                    </div>

                                    <p>
                                        <strong>Appointment Date:</strong>{" "}
                                        {formatDate(appointment.appointmentDate)}
                                    </p>

                                    <p>
                                        <strong>Booking Created:</strong>{" "}
                                        {formatDate(appointment.createdAt)}
                                    </p>

                                    {appointment.message && (
                                        <p>
                                            <strong>Message:</strong>{" "}
                                            {appointment.message}
                                        </p>
                                    )}

                                    <span
                                        className={`appointment-status ${appointment.status}`}
                                    >
                                        {appointment.status}
                                    </span>

                                </div>

                                {/* Owner Actions */}
                                {appointment.status === "pending" && (
                                    <div className="owner-appointment-actions">

                                        <button
                                            className="owner-accept-button"
                                            onClick={() =>
                                                handleConfirmReceived(appointment._id)
                                            }
                                            disabled={
                                                updatingReceivedId === appointment._id
                                            }
                                        >
                                            {updatingReceivedId === appointment._id
                                                ? "Please wait..."
                                                : "Accept Appointment"}
                                        </button>

                                        <button
                                            className="owner-cancel-button"
                                            onClick={() =>
                                                handleCancelReceived(appointment._id)
                                            }
                                            disabled={
                                                updatingReceivedId === appointment._id
                                            }
                                        >
                                            {updatingReceivedId === appointment._id
                                                ? "Please wait..."
                                                : "Cancel Appointment"}
                                        </button>

                                    </div>
                                )}

                            </div>
                        ))}

                    </div>
                )}

            </section>

        </div>
    );
};

export default Dashboard;
