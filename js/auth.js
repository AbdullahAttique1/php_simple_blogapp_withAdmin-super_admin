// Runs on every page. Checks who is logged in, protects pages, builds the nav.
// Page scripts can `await authReady` to get the user (or null).
// data-auth on <body>: "required" = login needed, "admin" = super admin only,
// "guest" = only for logged-out visitors.

async function initAuth() {
    const mode = document.body.dataset.auth;
    let user = null;

    try {
        const res = await fetch("api/me.php");
        const data = await res.json();
        user = data.user || null;
    } catch (e) {}

    if (mode === "required" && !user) {
        window.location.href = "login.html";
        return null;
    }

    if (mode === "admin" && (!user || user.role !== "admin")) {
        window.location.href = user ? "index.html" : "login.html";
        return null;
    }

    if (mode === "guest" && user) {
        window.location.href = "index.html";
        return user;
    }

    renderNav(user);
    return user;
}

function renderNav(user) {
    const nav = document.getElementById("nav");
    if (!nav) return;

    const page = location.pathname.split("/").pop() || "index.html";

    function link(href, text, className = "") {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = text;
        a.className = className;
        if (page === href) a.classList.add("active");
        return a;
    }

    nav.replaceChildren();

    if (user) {
        const name = document.createElement("span");
        name.className = "user-name";
        name.textContent = "Hi, " + user.name;

        const logout = document.createElement("button");
        logout.className = "logout-btn";
        logout.textContent = "Logout";
        logout.addEventListener("click", async () => {
            await fetch("api/logout.php", { method: "POST" });
            window.location.href = "login.html";
        });

        nav.append(link("index.html", "Home"));

        if (user.role === "admin") {
            nav.append(link("dashboard.html", "Dashboard"));
        }

        nav.append(link("add-blog.html", "+ Add Blog", "add-btn"), name, logout);
    } else {
        nav.append(link("login.html", "Login", "login-link"), link("signup.html", "Sign Up", "add-btn"));
    }
}

const authReady = initAuth();