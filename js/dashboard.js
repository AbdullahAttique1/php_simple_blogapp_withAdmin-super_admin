const dashMessage = document.getElementById("dashMessage");
const rankList = document.getElementById("rankList");
const userRows = document.getElementById("userRows");

let blogs = [];

function say(text, isError = false) {
    dashMessage.textContent = text;
    dashMessage.style.color = isError ? "#c0392b" : "#287b48";
}

async function api(url, data) {
    const options = data ? { method: "POST", body: data } : {};
    const res = await fetch("api/" + url, options);
    const result = await safeJson(res);
    if (!res.ok || !result.success) throw new Error(result.message || "Something went wrong");
    return result;
}

function button(text, className, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.className = className;
    b.addEventListener("click", onClick);
    return b;
}

// ---------- BLOG RANKING ----------

function renderBlogs() {
    rankList.replaceChildren();

    if (blogs.length === 0) {
        rankList.textContent = "No blogs yet.";
        return;
    }

    blogs.forEach((blog, i) => {
        const li = document.createElement("li");

        const info = document.createElement("div");
        info.className = "rank-info";

        const title = document.createElement("strong");
        title.textContent = blog.title;

        const by = document.createElement("span");
        by.textContent = "By " + (blog.author || "Unknown");

        info.append(title, by);

        const actions = document.createElement("div");
        actions.className = "rank-actions";

        const up = button("↑", "edit-btn", () => move(i, -1));
        const down = button("↓", "edit-btn", () => move(i, 1));
        up.disabled = i === 0;
        down.disabled = i === blogs.length - 1;

        const edit = document.createElement("a");
        edit.href = "edit-blog.html?id=" + blog.id;
        edit.textContent = "Edit";
        edit.className = "mini-link";

        const del = button("Delete", "delete-btn", () => deleteBlog(blog));

        actions.append(up, down, edit, del);
        li.append(info, actions);
        rankList.append(li);
    });
}

async function move(index, step) {
    const target = index + step;
    if (target < 0 || target >= blogs.length) return;

    [blogs[index], blogs[target]] = [blogs[target], blogs[index]];
    renderBlogs();

    try {
        const data = new FormData();
        data.append("order", JSON.stringify(blogs.map(b => b.id)));
        await api("admin_rank.php", data);
        say("Order saved.");
    } catch (err) {
        say(err.message, true);
        loadAll();
    }
}

async function deleteBlog(blog) {
    if (!confirm('Delete "' + blog.title + '"?')) return;

    try {
        const data = new FormData();
        data.append("id", blog.id);
        await api("delete.php", data);
        say("Blog deleted.");
        loadAll();
    } catch (err) {
        say(err.message, true);
    }
}

// ---------- USERS ----------

function renderUsers(users, me) {
    userRows.replaceChildren();
    document.getElementById("userCount").textContent = users.length + " accounts";

    users.forEach(user => {
        const tr = document.createElement("tr");

        [user.name, user.email, user.role, user.blog_count].forEach((value, index) => {
            const td = document.createElement("td");

            if (index === 2) {
                const badge = document.createElement("span");
                badge.className = "badge " + value;
                badge.textContent = value;
                td.append(badge);
            } else {
                td.textContent = value;
            }

            tr.append(td);
        });

        const action = document.createElement("td");

        if (user.role !== "admin" && Number(user.id) !== Number(me)) {
            action.append(button("Delete", "delete-btn", () => deleteUser(user)));
        }

        tr.append(action);
        userRows.append(tr);
    });
}

async function deleteUser(user) {
    const ok = confirm(
        "Delete " + user.name + " and all " + user.blog_count + " of their blogs? This cannot be undone."
    );
    if (!ok) return;

    try {
        const data = new FormData();
        data.append("id", user.id);
        const result = await api("admin_delete_user.php", data);
        say(result.message);
        loadAll();
    } catch (err) {
        say(err.message, true);
    }
}

// ---------- LOAD ----------

async function loadAll() {
    const user = await authReady;
    if (!user) return;

    try {
        const [blogResult, userResult] = await Promise.all([
            api("retrieve.php"),
            api("admin_users.php")
        ]);

        blogs = blogResult.blogs;
        renderBlogs();
        renderUsers(userResult.users, userResult.me);
    } catch (err) {
        say(err.message, true);
    }
}

loadAll();