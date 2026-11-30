
export interface Property {
    _id: string;
    title: string;
    description: string;
    price: number;

    propertyType:
        | "apartment"
        | "house"
        | "villa"
        | "plot"
        | "commercial";

    listingType: "sale" | "rent";

    location: string;
    area: number;
    areaUnit: "sqft" | "sqm" | "acre";

    bedrooms: number;
    bathrooms: number;

    images: string[];

    owner: {
        _id: string;
        name: string;
    } | string;

    status: "available" | "sold" | "rented";

    createdAt: string;
    updatedAt: string;
}
