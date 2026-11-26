const API = "api/";

// ==================================
// 1. ADD BLOG
// ==================================

const blogForm = document.getElementById("blogForm");

if (blogForm) {

    const imageInput = document.getElementById("image");
    const imageUrlInput = document.getElementById("image_url");
    const imagePreview = document.getElementById("imagePreview");

    function showPreview(src) {
        if (src) {
            imagePreview.src = src;
            imagePreview.classList.add("visible");
        } else {
            imagePreview.removeAttribute("src");
            imagePreview.classList.remove("visible");
        }
    }

    // Preview a chosen file
    imageInput.addEventListener("change", () => {
        const file = imageInput.files[0];
        showPreview(file ? URL.createObjectURL(file) : imageUrlInput.value.trim());
    });

    // Preview a pasted Unsplash URL (only if no file is chosen)
    imageUrlInput.addEventListener("change", () => {
        if (!imageInput.files[0]) {
            showPreview(imageUrlInput.value.trim());
        }
    });

    blogForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const formData = new FormData(blogForm);
        const message = document.getElementById("formMessage");

        // Need either a file or a URL
        const hasFile = formData.get("image") && formData.get("image").name !== "";
        const hasUrl = formData.get("image_url").trim() !== "";

        if (!hasFile && !hasUrl) {
            message.style.color = "red";
            message.textContent = "Please upload an image or paste an Unsplash URL";
            return;
        }

        try {

            // Shrink big photos before uploading
            if (hasFile) {
                formData.set("image", await compressImage(formData.get("image")));
            }

            const response = await fetch(API + "add.php", {
                method: "POST",
                body: formData
            });

            const result = await safeJson(response);

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Something went wrong");
            }

            message.style.color = "green";
            message.textContent = result.message;

            blogForm.reset();
            showPreview("");

        } catch (error) {

            message.style.color = "red";
            message.textContent = error.message;

        }

    });

}


// ==================================
// 2. RETRIEVE AND DISPLAY BLOGS
// ==================================

let allBlogs = [];

function initial(name) {
    return (name || "?").trim().charAt(0).toUpperCase();
}

function readTime(text) {
    const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200)) + " min read";
}

function formatDate(value) {
    if (!value) return "";
    const date = new Date(String(value).replace(" ", "T"));
    return isNaN(date) ? "" : date.toLocaleDateString(undefined, {
        month: "short", day: "numeric", year: "numeric"
    });
}

// Avatar + author name + date (used on cards and in the reader)
function buildMeta(blog) {
    const meta = document.createElement("div");
    meta.className = "blog-meta";

    const name = blog.author || "Unknown";
    const hue = (name.charCodeAt(0) * 37) % 360;

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.textContent = initial(name);
    avatar.style.background = "hsl(" + hue + " 80% 92%)";
    avatar.style.color = "hsl(" + hue + " 60% 36%)";

    const text = document.createElement("div");
    text.className = "meta-text";

    const author = document.createElement("span");
    author.className = "meta-author";
    author.textContent = name;

    const date = document.createElement("span");
    date.className = "meta-date";
    date.textContent = formatDate(blog.created_at);

    text.append(author, date);
    meta.append(avatar, text);

    return meta;
}

function buildCard(blog, featured) {

    const card = document.createElement("article");
    card.className = "blog-card" + (featured ? " featured" : "");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Read " + blog.title);

    // Image: works for both Unsplash URLs and local "uploads/..." paths
    if (blog.image_url) {
        const imageWrapper = document.createElement("div");
        imageWrapper.className = "blog-image";

        const img = document.createElement("img");
        img.src = blog.image_url;
        img.alt = blog.title;
        img.loading = "lazy";

        imageWrapper.append(img);
        card.append(imageWrapper);
    }

    const content = document.createElement("div");
    content.className = "blog-content";

    const title = document.createElement("h3");
    title.textContent = blog.title;

    const description = document.createElement("p");
    description.textContent = blog.description;

    const footer = document.createElement("div");
    footer.className = "blog-footer";

    const time = document.createElement("span");
    time.textContent = readTime(blog.description);
    footer.append(time);

    // Owner or super admin sees Edit / Delete
    if (blog.can_manage) {

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        editButton.addEventListener("click", (e) => {
            e.stopPropagation();
            window.location.href = "edit-blog.html?id=" + blog.id;
        });

        deleteButton.addEventListener("click", (e) => {
            e.stopPropagation();
            deleteBlog(blog.id);
        });

        footer.append(editButton, deleteButton);
    }

    content.append(buildMeta(blog), title, description, footer);
    card.append(content);

    card.addEventListener("click", () => openReader(blog));
    card.addEventListener("keydown", (e) => {
        if (e.key === "Enter") openReader(blog);
    });

    return card;
}

function buildEmptyState(heading, message, linkText, href) {
    const box = document.createElement("div");
    box.className = "empty-state";

    const h = document.createElement("h3");
    h.textContent = heading;

    const p = document.createElement("p");
    p.textContent = message;

    box.append(h, p);

    if (linkText) {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = linkText;
        box.append(a);
    }

    return box;
}

// Draw the cards that match the search box
function renderBlogs() {

    const container = document.getElementById("blogContainer");
    const searchInput = document.getElementById("searchInput");
    const count = document.getElementById("storyCount");

    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

    const list = allBlogs.filter(blog =>
        (blog.title + " " + blog.description + " " + (blog.author || ""))
            .toLowerCase()
            .includes(query)
    );

    container.replaceChildren();

    if (allBlogs.length === 0) {
        container.append(buildEmptyState(
            "No stories yet",
            "Be the first to publish something.",
            "Write a story",
            "add-blog.html"
        ));
    } else if (list.length === 0) {
        container.append(buildEmptyState(
            "No matches",
            "Nothing matches \u201c" + searchInput.value.trim() + "\u201d. Try a different word."
        ));
    } else {
        // the top-ranked story is featured (not while searching)
        list.forEach((blog, i) => {
            container.append(buildCard(blog, i === 0 && list.length > 1 && query === ""));
        });
    }

    if (count) {
        const writers = new Set(allBlogs.map(b => b.author).filter(Boolean)).size;
        count.textContent = allBlogs.length === 0
            ? ""
            : allBlogs.length + (allBlogs.length === 1 ? " story" : " stories")
              + (writers ? " from " + writers + (writers === 1 ? " writer" : " writers") : "");
    }
}

async function loadBlogs() {

    const container = document.getElementById("blogContainer");

    if (!container) return;

    await authReady; // nav is ready; blogs are public

    try {

        const response = await fetch(API + "retrieve.php");

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load blogs");
        }

        allBlogs = result.blogs;
        renderBlogs();

    } catch (error) {

        container.textContent = error.message;

    }

}

// Live search
const searchInput = document.getElementById("searchInput");
if (searchInput) {
    searchInput.addEventListener("input", renderBlogs);
}

// Reader: full story in a pop-up
const reader = document.getElementById("readerModal");

function openReader(blog) {
    if (!reader) return;

    const image = document.getElementById("readerImage");

    if (blog.image_url) {
        image.src = blog.image_url;
        image.alt = blog.title;
        image.hidden = false;
    } else {
        image.removeAttribute("src");
        image.hidden = true;
    }

    document.getElementById("readerMeta").replaceChildren(buildMeta(blog));
    document.getElementById("readerTitle").textContent = blog.title;
    document.getElementById("readerText").textContent = blog.description;

    reader.showModal();
    reader.scrollTop = 0;
    document.body.style.overflow = "hidden";
}

if (reader) {
    document.getElementById("readerClose").addEventListener("click", () => reader.close());

    // click on the dark backdrop closes it
    reader.addEventListener("click", (e) => {
        if (e.target === reader) reader.close();
    });

    reader.addEventListener("close", () => {
        document.body.style.overflow = "";
    });
}


// ==================================
// 3. DELETE BLOG
// ==================================

async function deleteBlog(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this blog?"
    );

    if (!confirmDelete) return;

    const formData = new FormData();

    formData.append("id", id);

    try {

        const response = await fetch(API + "delete.php", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Delete failed");
        }

        alert(result.message);

        loadBlogs();

    } catch (error) {

        alert(error.message);

    }

}


// ==================================
// 4. LOAD BLOGS ON HOMEPAGE
// ==================================

loadBlogs();