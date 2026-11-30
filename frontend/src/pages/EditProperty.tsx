
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import api from "../services/api";
import type { Property } from "../types/property";
import "./EditProperty.css";

interface PropertyResponse {
    success: boolean;
    message: string;
    property: Property;
}

interface EditFormData {
    title: string;
    description: string;
    price: string;
    propertyType: string;
    listingType: string;
    location: string;
    area: string;
    areaUnit: string;
    bedrooms: string;
    bathrooms: string;
    status: string;
}

const EditProperty = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [form, setForm] = useState<EditFormData>({
        title: "",
        description: "",
        price: "",
        propertyType: "apartment",
        listingType: "sale",
        location: "",
        area: "",
        areaUnit: "sqft",
        bedrooms: "0",
        bathrooms: "0",
        status: "available"
    });

    const [existingImages, setExistingImages] = useState<string[]>([]);
    const [newImages, setNewImages] = useState<File[]>([]);
    const [newPreviews, setNewPreviews] = useState<string[]>([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch existing property details
    useEffect(() => {
        const fetchProperty = async () => {
            try {
                setLoading(true);
                setError("");

                if (!id) {
                    setError("Property ID is missing.");
                    return;
                }

                const response = await api.get<PropertyResponse>(
                    `/properties/${id}`
                );

                const property = response.data.property;

                // Fill form with existing property details
                setForm({
                    title: property.title,
                    description: property.description,
                    price: String(property.price),
                    propertyType: property.propertyType,
                    listingType: property.listingType,
                    location: property.location,
                    area: String(property.area),
                    areaUnit: property.areaUnit,
                    bedrooms: String(property.bedrooms),
                    bathrooms: String(property.bathrooms),
                    status: property.status
                });

                setExistingImages(property.images || []);

            } catch (error) {
                console.error("Fetch Property Error:", error);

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

        fetchProperty();
    }, [id]);

    // Generate temporary previews for newly selected images
    useEffect(() => {
        const urls = newImages.map((image) =>
            URL.createObjectURL(image)
        );

        setNewPreviews(urls);

        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [newImages]);

    // Handle form fields
    const handleChange = (
        e: ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
    ) => {
        const { name, value } = e.currentTarget;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Handle new image selection
    const handleImageChange = (
        e: ChangeEvent<HTMLInputElement>
    ) => {
        const files = Array.from(e.currentTarget.files || []);

        setError("");
        setSuccess("");

        if (files.length > 4) {
            setError("Maximum 4 images are allowed.");
            e.currentTarget.value = "";
            setNewImages([]);
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        const invalidFile = files.find((file) => {
            return (
                !allowedTypes.includes(file.type) ||
                file.size > 5 * 1024 * 1024
            );
        });

        if (invalidFile) {
            setError(
                "Only JPG, PNG and WEBP images up to 5 MB are allowed."
            );

            e.currentTarget.value = "";
            setNewImages([]);
            return;
        }

        setNewImages(files);
    };

    // Submit updated property
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            if (!id) {
                setError("Property ID is missing.");
                return;
            }

            const formData = new FormData();

            // Add updated property details
            Object.entries(form).forEach(([key, value]) => {
                formData.append(key, value);
            });

            // Add new images only when selected
            newImages.forEach((image) => {
                formData.append("images", image);
            });

            const response = await api.put<PropertyResponse>(
                `/properties/${id}`,
                formData
            );

            setSuccess(response.data.message);

            // Update displayed images
            setExistingImages(
                response.data.property.images || []
            );

            setNewImages([]);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

        } catch (error) {
            console.error("Update Property Error:", error);

            if (axios.isAxiosError(error)) {
                setError(
                    error.response?.data?.message ||
                    "Unable to update property."
                );
            } else {
                setError("Something went wrong.");
            }

        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <main className="edit-property-page">
                <p className="edit-message">
                    Loading property details...
                </p>
            </main>
        );
    }

    if (error && existingImages.length === 0 && !form.title) {
        return (
            <main className="edit-property-page">
                <p className="edit-error">{error}</p>
                <Link to="/properties">Back to Properties</Link>
            </main>
        );
    }

    return (
        <main className="edit-property-page">

            <div className="edit-property-header">
                <div>
                    <p>PROPERTY MANAGEMENT</p>
                    <h1>Edit Property</h1>
                    <span>Update your property details and images.</span>
                </div>

                <Link to="/properties">
                    Back to Properties
                </Link>
            </div>

            <form
                className="edit-property-form"
                onSubmit={handleSubmit}
            >
                <h2>Property Information</h2>

                <div className="edit-form-grid">

                    <div className="edit-form-field full-width">
                        <label htmlFor="title">Property Title *</label>
                        <input
                            id="title"
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="edit-form-field full-width">
                        <label htmlFor="description">Description *</label>
                        <textarea
                            id="description"
                            name="description"
                            rows={4}
                            value={form.description}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="price">Price (₹) *</label>
                        <input
                            id="price"
                            name="price"
                            type="number"
                            min="0"
                            value={form.price}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="propertyType">Property Type</label>
                        <select
                            id="propertyType"
                            name="propertyType"
                            value={form.propertyType}
                            onChange={handleChange}
                        >
                            <option value="apartment">Apartment</option>
                            <option value="house">House</option>
                            <option value="villa">Villa</option>
                            <option value="plot">Plot</option>
                            <option value="commercial">Commercial</option>
                        </select>
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="listingType">Listing Type</label>
                        <select
                            id="listingType"
                            name="listingType"
                            value={form.listingType}
                            onChange={handleChange}
                        >
                            <option value="sale">For Sale</option>
                            <option value="rent">For Rent</option>
                        </select>
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="location">Location *</label>
                        <input
                            id="location"
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="area">Area *</label>
                        <input
                            id="area"
                            name="area"
                            type="number"
                            min="0"
                            value={form.area}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="areaUnit">Area Unit</label>
                        <select
                            id="areaUnit"
                            name="areaUnit"
                            value={form.areaUnit}
                            onChange={handleChange}
                        >
                            <option value="sqft">Square Feet</option>
                            <option value="sqm">Square Meter</option>
                            <option value="acre">Acre</option>
                        </select>
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="bedrooms">Bedrooms</label>
                        <input
                            id="bedrooms"
                            name="bedrooms"
                            type="number"
                            min="0"
                            value={form.bedrooms}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="bathrooms">Bathrooms</label>
                        <input
                            id="bathrooms"
                            name="bathrooms"
                            type="number"
                            min="0"
                            value={form.bathrooms}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="edit-form-field">
                        <label htmlFor="status">Property Status</label>
                        <select
                            id="status"
                            name="status"
                            value={form.status}
                            onChange={handleChange}
                        >
                            <option value="available">Available</option>
                            <option value="sold">Sold</option>
                            <option value="rented">Rented</option>
                        </select>
                    </div>

                </div>

                {/* Existing or new images */}
                <section className="edit-images-section">
                    <h2>Property Images</h2>

                    {newImages.length > 0 ? (
                        <>
                            <p className="image-warning">
                                New images selected. Saving will replace
                                the existing gallery.
                            </p>

                            <div className="edit-image-grid">
                                {newPreviews.map((image, index) => (
                                    <img
                                        key={image}
                                        src={image}
                                        alt={`New property image ${index + 1}`}
                                    />
                                ))}
                            </div>
                        </>
                    ) : (
                        <>
                            <p>Current property images:</p>

                            <div className="edit-image-grid">
                                {existingImages.length > 0 ? (
                                    existingImages.map((image, index) => (
                                        <img
                                            key={`${image}-${index}`}
                                            src={image}
                                            alt={`Property image ${index + 1}`}
                                        />
                                    ))
                                ) : (
                                    <p>No images available.</p>
                                )}
                            </div>

                            <p className="image-help">
                                Select new images only if you want to
                                replace the current gallery.
                            </p>
                        </>
                    )}

                    <input
                        ref={fileInputRef}
                        type="file"
                        name="images"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleImageChange}
                    />
                </section>

                {error && (
                    <p className="edit-error">{error}</p>
                )}

                {success && (
                    <p className="edit-success">{success}</p>
                )}

                <button
                    type="submit"
                    className="edit-submit-button"
                    disabled={submitting}
                >
                    {submitting ? "Updating..." : "Save Changes"}
                </button>

            </form>

            {success && (
                <button
                    type="button"
                    className="back-to-properties"
                    onClick={() => navigate("/properties")}
                >
                    View Properties
                </button>
            )}

        </main>
    );
};

export default EditProperty;
