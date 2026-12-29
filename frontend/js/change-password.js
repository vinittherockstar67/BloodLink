const form = document.getElementById("passwordForm");
const message = document.getElementById("message");
const button = form.querySelector("button");
const token = sessionStorage.getItem("access_token");

if(!token) {
    window.location.replace("login.html")
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    message.className = "error-message";
    
    if(currentPassword === newPassword) {
        message.textContent = "New Password must be Different."
        return;
    }
    
    if(newPassword !== confirmPassword) {
        message.textContent = "Passwords do not Match";
        return;
    }

    if(new TextEncoder().encode(newPassword).length > 72) {
        message.textContent = "Password cannot exceed 72 Bytes."
        return;
    }

    const data = {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword
    };

    try {
        button.disabled = true;
        button.textContent = "Updating...";
        message.textContent ="";

        await apiRequest("/users/me/password", "PATCH", data);

        sessionStorage.removeItem("access_token");
        form.reset();
        message.className = "success-message";
        message.textContent = "Password Changed, Please Login Again...."

        button.textContent = "Redirecting....";
        setTimeout(function() {
            window.location.replace("login.html");
        }, 2000);
    }

    catch(error) {
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }

        message.className = "error-message";
        message.textContent = error.message

        button.disabled = false;
        button.textContent = "Change Password";
    }

    });