// Handles the login and signup forms
function handleAuthForm(formId, endpoint) {
    const form = document.getElementById(formId);
    if (!form) return;

    const message = document.getElementById("formMessage");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        message.style.color = "#777";
        message.textContent = "Please wait...";

        try {
            const res = await fetch("api/" + endpoint, {
                method: "POST",
                body: new FormData(form)
            });
            const result = await safeJson(res);

            if (!res.ok || !result.success) {
                throw new Error(result.message || "Something went wrong");
            }

            window.location.href = "index.html";

        } catch (err) {
            message.style.color = "#c0392b";
            message.textContent = err.message;
        }
    });
}

handleAuthForm("loginForm", "login.php");
handleAuthForm("signupForm", "signup.php");
