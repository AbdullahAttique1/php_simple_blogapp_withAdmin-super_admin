const form = document.getElementById("editForm");
const message = document.getElementById("formMessage");
const imageInput = document.getElementById("image");
const imageUrlInput = document.getElementById("image_url");
const imagePreview = document.getElementById("imagePreview");
const params = new URLSearchParams(window.location.search);
const blogId = params.get("id");

let currentImage = "";

function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#c0392b" : "#27ae60";
}

function showPreview(src) {
    if (src) {
        imagePreview.src = src;
        imagePreview.classList.add("visible");
    } else {
        imagePreview.removeAttribute("src");
        imagePreview.classList.remove("visible");
    }
}

// Preview a newly chosen file
imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    showPreview(file ? URL.createObjectURL(file) : currentImage);
});

// Preview a pasted Unsplash URL (only if no file is chosen)
imageUrlInput.addEventListener("change", () => {
    if (!imageInput.files[0] && imageUrlInput.value.trim()) {
        showPreview(imageUrlInput.value.trim());
    }
});

// Load the existing blog into the form
async function loadBlog() {
    if (!blogId) {
        showMessage("No blog ID provided.", true);
        form.querySelector("button[type=submit]").disabled = true;
        return;
    }

    try {
        const user = await authReady;
        if (!user) return;

        const res = await fetch("api/retrieve.php?id=" + encodeURIComponent(blogId));
        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.message || "Unable to load blog");
        }

        const blog = result.blogs.find(b => String(b.id) === String(blogId));

        if (!blog) {
            showMessage("Blog not found.", true);
            return;
        }

        if (!blog.can_manage) {
            showMessage("You can only edit your own blogs.", true);
            form.querySelector("button[type=submit]").disabled = true;
            return;
        }

        document.getElementById("blogId").value = blog.id;
        document.getElementById("title").value = blog.title;
        document.getElementById("description").value = blog.description;

        currentImage = blog.image_url || "";

        // Only show the URL in the text box if it is an Unsplash link
        if (currentImage.startsWith("https://")) {
            imageUrlInput.value = currentImage;
        }

        showPreview(currentImage);

    } catch (err) {
        showMessage(err.message, true);
    }
}

// Submit changes to update.php
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(form);

    try {
        // Shrink big photos before uploading
        const chosen = formData.get("image");
        if (chosen && chosen.name !== "") {
            formData.set("image", await compressImage(chosen));
        }

        const res = await fetch("api/update.php", {
            method: "POST",
            body: formData
        });
        const result = await safeJson(res);

        if (res.ok && result.success) {
            showMessage("Blog updated successfully! Redirecting...");
            setTimeout(() => window.location.href = "index.html", 1000);
        } else {
            showMessage(result.message || "Update failed.", true);
        }
    } catch (err) {
        showMessage(err.message || "Something went wrong.", true);
    }
});

loadBlog();