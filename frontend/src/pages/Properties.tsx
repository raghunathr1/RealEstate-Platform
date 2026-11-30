import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import {
    MapPin,
    BedDouble,
    Bath,
    Ruler
} from "lucide-react";
import axios from "axios";

import api from "../services/api";
import type { Property } from "../types/property";
import { useAuth } from "../context/AuthContext";
import "./Properties.css";

interface PropertiesResponse {
    success: boolean;
    count: number;
    properties: Property[];
}

interface PropertyFilters {
    minPrice: string;
    maxPrice: string;
    propertyType: string;
    location: string;
    minArea: string;
    maxArea: string;
}

const emptyFilters: PropertyFilters = {
    minPrice: "",
    maxPrice: "",
    propertyType: "",
    location: "",
    minArea: "",
    maxArea: ""
};

const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
};

const PropertyCard = ({
    property,
    currentUserId,
    onDelete,
    deleting
}: {
    property: Property;
    currentUserId: string;
    onDelete: (id: string) => void;
    deleting: boolean;
}) => {

    const [activeImage, setActiveImage] = useState(0);

    // Get property owner ID
    const ownerId =
        typeof property.owner === "string"
            ? property.owner
            : property.owner?._id;

    // Check whether logged-in user owns this property
    const isOwner = Boolean(
        currentUserId &&
        ownerId &&
        currentUserId === ownerId
    );

    // Get owner name
    const ownerName =
        typeof property.owner === "string"
            ? "Property Owner"
            : property.owner?.name || "Property Owner";

    return (
        <article className="property-card">

            {/* Property Image Gallery */}
            <div className="property-gallery">

                {property.images?.length > 0 ? (
                    <>
                        <img
                            src={property.images[activeImage]}
                            alt={property.title}
                            className="property-main-image"
                            loading="lazy"
                        />

                        {/* Image Thumbnails */}
                        {property.images.length > 1 && (
                            <div className="property-thumbnails">

                                {property.images.map((image, index) => (
                                    <button
                                        type="button"
                                        key={`${image}-${index}`}
                                        className={
                                            activeImage === index
                                                ? "thumbnail active"
                                                : "thumbnail"
                                        }
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`View image ${index + 1}`}
                                    >
                                        <img
                                            src={image}
                                            alt=""
                                        />
                                    </button>
                                ))}

                            </div>
                        )}
                    </>
                ) : (
                    <div className="no-property-image">
                        No Image Available
                    </div>
                )}

                {/* Property Status */}
                <span className="property-status">
                    {property.status}
                </span>

            </div>

            {/* Property Information */}
            <div className="property-card-content">

                <p className="property-location">
                    <MapPin size={16} strokeWidth={2} />
                    <span>{property.location}</span>
                </p>

                <h2>{property.title}</h2>

                <p className="property-description">
                    {property.description}
                </p>

                {/* Property Features */}
                <div className="property-features">

                    <span>
                        <BedDouble size={16} strokeWidth={1.8} />
                        {property.bedrooms} Beds
                    </span>

                    <span>
                        <Bath size={16} strokeWidth={1.8} />
                        {property.bathrooms} Baths
                    </span>

                    <span>
                        <Ruler size={16} strokeWidth={1.8} />
                        {property.area} {property.areaUnit}
                    </span>

                </div>

                {/* Price and Owner */}
                <div className="property-card-footer">

                    <div>
                        <strong>
                            {formatPrice(property.price)}
                        </strong>

                        <p>
                            Posted by {ownerName}
                        </p>
                    </div>

                    <span className="property-type">
                        {property.propertyType}
                    </span>

                </div>

                {/* Booking Button */}
                {property.status === "available" && !isOwner && (
                    <div className="property-booking-action">

                        <Link
                            to={`/book-appointment/${property._id}`}
                            className="book-property-link"
                        >
                            Book Appointment
                        </Link>

                    </div>
                )}

                {/* Edit and Delete Buttons - Only Owner */}
                {isOwner && (
                    <div className="property-owner-actions">

                        <Link
                            to={`/edit-property/${property._id}`}
                            className="edit-property-link"
                        >
                            Edit Property
                        </Link>

                        <button
                            type="button"
                            className="delete-property-button"
                            onClick={() => onDelete(property._id)}
                            disabled={deleting}
                        >
                            {deleting
                                ? "Deleting..."
                                : "Delete Property"}
                        </button>

                    </div>
                )}

            </div>

        </article>
    );
};

// ========================================
// MAIN PROPERTIES PAGE
// ========================================

const Properties = () => {

    const [properties, setProperties] = useState<Property[]>([]);

    const [filters, setFilters] =
        useState<PropertyFilters>(emptyFilters);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [deletingId, setDeletingId] = useState<string | null>(null);

    // Get logged-in user from AuthContext
    const { user, isAuthenticated } = useAuth();

    const currentUserId = user?.id || user?._id || "";

    // ========================================
    // FETCH ALL PROPERTIES
    // ========================================

    const fetchProperties = useCallback(
        async (appliedFilters: PropertyFilters) => {

            try {
                setLoading(true);
                setError("");

                const params: Record<string, string> = {};

                Object.entries(appliedFilters).forEach(
                    ([key, value]) => {

                        if (value.trim() !== "") {
                            params[key] = value.trim();
                        }

                    }
                );

                const response = await api.get<PropertiesResponse>(
                    "/properties",
                    { params }
                );

                setProperties(
                    response.data.properties || []
                );

            } catch (error) {

                console.error(
                    "Fetch Properties Error:",
                    error
                );

                if (axios.isAxiosError(error)) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load properties."
                    );
                } else {
                    setError("Something went wrong.");
                }

            } finally {
                setLoading(false);
            }

        },
        []
    );

    // ========================================
    // LOAD PROPERTIES WHEN PAGE OPENS
    // ========================================

    useEffect(() => {
        fetchProperties(emptyFilters);
    }, [fetchProperties]);

    // ========================================
    // HANDLE FILTER INPUTS
    // ========================================

    const handleFilterChange = (
        e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {

        const { name, value } = e.currentTarget;

        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));

    };

    // ========================================
    // SEARCH PROPERTIES
    // ========================================

    const handleSearch = (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        setNotice("");

        fetchProperties(filters);

    };

    // ========================================
    // RESET FILTERS
    // ========================================

    const handleReset = () => {

        setFilters(emptyFilters);
        setNotice("");

        fetchProperties(emptyFilters);

    };

    // ========================================
    // DELETE PROPERTY
    // ========================================

    const handleDeleteProperty = async (
        propertyId: string
    ) => {

        const confirmed = window.confirm(
            "Are you sure you want to delete this property? This action cannot be undone."
        );

        if (!confirmed) {
            return;
        }

        try {

            setDeletingId(propertyId);
            setError("");
            setNotice("");

            // Call backend DELETE API
            const response = await api.delete(
                `/properties/${propertyId}`
            );

            setNotice(
                response.data.message ||
                "Property deleted successfully."
            );

            // Refresh property listing
            await fetchProperties(filters);

        } catch (error) {

            console.error(
                "Delete Property Error:",
                error
            );

            if (axios.isAxiosError(error)) {
                setError(
                    error.response?.data?.message ||
                    "Unable to delete property."
                );
            } else {
                setError("Something went wrong.");
            }

        } finally {
            setDeletingId(null);
        }

    };

    // ========================================
    // MAIN UI
    // ========================================

    return (
        <main className="properties-page">

            {/* PAGE HEADING */}
            <section className="properties-heading">

                <div>
                    <p>FIND YOUR DREAM PROPERTY</p>

                    <h1>Explore Properties</h1>

                    <span>
                        Discover apartments, houses and properties
                        that match your needs.
                    </span>
                </div>

                {/* HEADER ACTIONS */}
                <div className="properties-heading-actions">

                    {isAuthenticated ? (
                        <>
                            <Link
                                to="/dashboard"
                                className="add-property-link"
                            >
                                My Dashboard
                            </Link>

                            <Link
                                to="/add-property"
                                className="add-property-link"
                            >
                                + Add Property
                            </Link>
                        </>
                    ) : (
                        <Link
                            to="/login"
                            className="add-property-link"
                        >
                            Login to Add Property
                        </Link>
                    )}

                </div>

            </section>

            {/* PROPERTY FILTERS */}
            <form
                className="property-filters"
                onSubmit={handleSearch}
            >

                <div className="filter-field">

                    <label htmlFor="minPrice">
                        Minimum Price (₹)
                    </label>

                    <input
                        id="minPrice"
                        type="number"
                        name="minPrice"
                        placeholder="e.g. 2000000"
                        value={filters.minPrice}
                        onChange={handleFilterChange}
                        min="0"
                    />

                </div>

                <div className="filter-field">

                    <label htmlFor="maxPrice">
                        Maximum Price (₹)
                    </label>

                    <input
                        id="maxPrice"
                        type="number"
                        name="maxPrice"
                        placeholder="e.g. 5000000"
                        value={filters.maxPrice}
                        onChange={handleFilterChange}
                        min="0"
                    />

                </div>

                <div className="filter-field">

                    <label htmlFor="propertyType">
                        Property Type
                    </label>

                    <select
                        id="propertyType"
                        name="propertyType"
                        value={filters.propertyType}
                        onChange={handleFilterChange}
                    >
                        <option value="">All Types</option>
                        <option value="apartment">Apartment</option>
                        <option value="house">House</option>
                        <option value="villa">Villa</option>
                        <option value="plot">Plot</option>
                        <option value="commercial">Commercial</option>
                    </select>

                </div>

                <div className="filter-field">

                    <label htmlFor="location">
                        Location
                    </label>

                    <input
                        id="location"
                        type="text"
                        name="location"
                        placeholder="Search city or location"
                        value={filters.location}
                        onChange={handleFilterChange}
                    />

                </div>

                <div className="filter-field">

                    <label htmlFor="minArea">
                        Minimum Area
                    </label>

                    <input
                        id="minArea"
                        type="number"
                        name="minArea"
                        placeholder="Minimum sqft"
                        value={filters.minArea}
                        onChange={handleFilterChange}
                        min="0"
                    />

                </div>

                <div className="filter-field">

                    <label htmlFor="maxArea">
                        Maximum Area
                    </label>

                    <input
                        id="maxArea"
                        type="number"
                        name="maxArea"
                        placeholder="Maximum sqft"
                        value={filters.maxArea}
                        onChange={handleFilterChange}
                        min="0"
                    />

                </div>

                {/* FILTER BUTTONS */}
                <div className="filter-actions">

                    <button
                        type="submit"
                        className="search-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Searching..."
                            : "Search Properties"}
                    </button>

                    <button
                        type="button"
                        className="reset-button"
                        onClick={handleReset}
                        disabled={loading}
                    >
                        Reset Filters
                    </button>

                </div>

            </form>

            {/* SUCCESS MESSAGE */}
            {notice && (
                <p className="property-success">
                    {notice}
                </p>
            )}

            {/* ERROR MESSAGE */}
            {!loading && error && (
                <p className="property-error">
                    {error}
                </p>
            )}

            {/* PROPERTY RESULTS */}
            <section className="property-results">

                <div className="results-heading">

                    <h2>Available Properties</h2>

                    <span>
                        {properties.length} Properties Found
                    </span>

                </div>

                {/* LOADING */}
                {loading && (
                    <p className="property-message">
                        Loading properties...
                    </p>
                )}

                {/* EMPTY STATE */}
                {!loading &&
                    !error &&
                    properties.length === 0 && (

                    <p className="property-message">
                        No properties found. Try different filters.
                    </p>

                )}

                {/* PROPERTY CARDS */}
                {!loading &&
                    !error &&
                    properties.length > 0 && (

                    <div className="properties-grid">

                        {properties.map((property) => (

                            <PropertyCard
                                key={property._id}
                                property={property}
                                currentUserId={currentUserId}
                                onDelete={handleDeleteProperty}
                                deleting={deletingId === property._id}
                            />

                        ))}

                    </div>

                )}

            </section>

        </main>
    );
};

export default Properties;
