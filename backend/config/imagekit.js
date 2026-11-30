
const createImageKitClient = async () => {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

    if (!privateKey) {
        throw new Error("ImageKit Private Key is missing in .env");
    }

    // Load ImageKit SDK
    const { default: ImageKit } = await import("@imagekit/nodejs");

    // Create ImageKit client
    const imagekit = new ImageKit({
        privateKey: privateKey
    });

    return imagekit;
};

module.exports = createImageKitClient;
