// Safely read a JSON response. If PHP printed a warning/HTML around it,
// try to rescue the JSON; otherwise show a readable error.
async function safeJson(response) {
    const text = await response.text();

    try {
        return JSON.parse(text);
    } catch (e) {}

    const start = text.indexOf('{"success"');
    if (start !== -1) {
        try {
            return JSON.parse(text.slice(start));
        } catch (e) {}
    }

    const clean = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    throw new Error("Server error: " + clean.slice(0, 200));
}

// Shrinks large photos in the browser before upload (max 1600px, JPEG).
// GIFs and unreadable files are returned unchanged.
function compressImage(file, maxSize = 1600, quality = 0.82) {
    return new Promise((resolve) => {
        if (!file || !file.type.startsWith("image/") || file.type === "image/gif") {
            return resolve(file);
        }

        const url = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(url);

            const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
            const width = Math.round(img.width * scale);
            const height = Math.round(img.height * scale);

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff"; // for transparent PNGs
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob((blob) => {
                if (!blob || (scale === 1 && blob.size >= file.size)) {
                    return resolve(file);
                }
                const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
                resolve(new File([blob], name, { type: "image/jpeg" }));
            }, "image/jpeg", quality);
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file);
        };

        img.src = url;
    });
}