
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import api from "../services/api";
import "./AddProperty.css";

interface PropertyFormData {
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
}

const initialForm: PropertyFormData = {
    title: "",
    description: "",
    price: "",
    propertyType: "apartment",
    listingType: "sale",
    location: "",
    area: "",
    areaUnit: "sqft",
    bedrooms: "0",
    bathrooms: "0"
};

interface CreatePropertyResponse {
    success: boolean;
    message: string;
}

const AddProperty = () => {
    const navigate = useNavigate();
    const formRef = useRef<HTMLFormElement>(null);

    const [form, setForm] = useState<PropertyFormData>(initialForm);

    const [images, setImages] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Generate temporary image previews
    useEffect(() => {
        const urls = images.map((image) =>
            URL.createObjectURL(image)
        );

        setPreviews(urls);

        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [images]);

    // Handle text and select fields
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

    // Handle image selection
    const handleImageChange = (
        e: ChangeEvent<HTMLInputElement>
    ) => {
        const selectedFiles = Array.from(
            e.currentTarget.files || []
        );

        setError("");
        setSuccess("");

        if (selectedFiles.length > 4) {
            setError("You can upload maximum 4 images.");
            e.currentTarget.value = "";
            setImages([]);
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        const invalidFile = selectedFiles.find((file) => {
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
            setImages([]);
            return;
        }

        setImages(selectedFiles);
    };

    // Submit property details and images
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        try {
            setLoading(true);
            setError("");
            setSuccess("");

            const formData = new FormData();

            // Add property details
            Object.entries(form).forEach(([key, value]) => {
                formData.append(key, value);
            });

            // Add all images with the same field name
            images.forEach((image) => {
                formData.append("images", image);
            });

            const response =
                await api.post<CreatePropertyResponse>(
                    "/properties",
                    formData
                );

            setSuccess(response.data.message);

            // Reset form after successful creation
            setForm(initialForm);
            setImages([]);
            formRef.current?.reset();

        } catch (error) {
            if (axios.isAxiosError(error)) {
                setError(
                    error.response?.data?.message ||
                    "Unable to create property."
                );
            } else {
                setError("Something went wrong. Please try again.");
            }

        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="add-property-page">

            <div className="add-property-header">
                <div>
                    <p>REAL ESTATE MANAGEMENT</p>
                    <h1>Add New Property</h1>
                    <span>
                        Enter property details and upload photos.
                    </span>
                </div>

                <Link to="/properties">
                    Browse Properties
                </Link>
            </div>

            <form
                ref={formRef}
                className="add-property-form"
                onSubmit={handleSubmit}
            >

                <h2>Basic Information</h2>

                <div className="add-form-grid">

                    <div className="add-form-field full-width">
                        <label htmlFor="title">
                            Property Title *
                        </label>

                        <input
                            id="title"
                            name="title"
                            type="text"
                            placeholder="e.g. 2 BHK Modern Apartment"
                            value={form.title}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="add-form-field full-width">
                        <label htmlFor="description">
                            Description *
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            placeholder="Describe your property..."
                            value={form.description}
                            onChange={handleChange}
                            rows={4}
                            required
                        />
                    </div>

                    <div className="add-form-field">
                        <label htmlFor="price">Price (₹) *</label>

                        <input
                            id="price"
                            name="price"
                            type="number"
                            min="0"
                            placeholder="4500000"
                            value={form.price}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="add-form-field">
                        <label htmlFor="propertyType">
                            Property Type *
                        </label>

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

                    <div className="add-form-field">
                        <label htmlFor="listingType">
                            Listing Type
                        </label>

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

                    <div className="add-form-field">
                        <label htmlFor="location">Location *</label>

                        <input
                            id="location"
                            name="location"
                            type="text"
                            placeholder="Nashik, Maharashtra"
                            value={form.location}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="add-form-field">
                        <label htmlFor="area">Area *</label>

                        <input
                            id="area"
                            name="area"
                            type="number"
                            min="0"
                            placeholder="1200"
                            value={form.area}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="add-form-field">
                        <label htmlFor="areaUnit">
                            Area Unit
                        </label>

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

                    <div className="add-form-field">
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

                    <div className="add-form-field">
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

                </div>

                {/* Image Upload Section */}
                <section className="image-upload-section">

                    <h2>Property Images</h2>

                    <p>
                        Select up to 4 JPG, PNG or WEBP images.
                        Maximum 5 MB per image.
                    </p>

                    <input
                        type="file"
                        name="images"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleImageChange}
                    />

                    {images.length > 0 && (
                        <p className="selected-image-count">
                            {images.length} of 4 images selected
                        </p>
                    )}

                    <div className="image-preview-grid">
                        {previews.map((preview, index) => (
                            <div
                                className="image-preview"
                                key={preview}
                            >
                                <img
                                    src={preview}
                                    alt={`Property preview ${index + 1}`}
                                />

                                <span>Image {index + 1}</span>
                            </div>
                        ))}
                    </div>

                </section>

                {error && (
                    <p className="add-property-error">
                        {error}
                    </p>
                )}

                {success && (
                    <p className="add-property-success">
                        {success}
                    </p>
                )}

                <button
                    type="submit"
                    className="add-property-submit"
                    disabled={loading}
                >
                    {loading
                        ? "Uploading Property..."
                        : "Add Property"}
                </button>

            </form>

        </main>
    );
};

export default AddProperty;
