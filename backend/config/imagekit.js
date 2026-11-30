const createImageKitClient = async () => {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

    if (!privateKey) {
        throw new Error("ImageKit Private Key is missing in .env");
    }
    const { default: ImageKit } = await import("@imagekit/nodejs");

    const imagekit = new ImageKit({
        privateKey: privateKey
    });

    return imagekit;
};

module.exports = createImageKitClient;
