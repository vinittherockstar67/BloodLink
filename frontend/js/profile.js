const form = document.getElementById("profileForm");
const fullName = document.getElementById("fullName");
const email = document.getElementById("email");
const createdAt = document.getElementById("createdAt");
const message = document.getElementById("message");
const button = form.querySelector("button");

function handleError(error) {
    if (error.status === 401) {
        sessionStorage.removeItem("access_token");
        window.location.replace("login.html");
        return ;
    }

    message.className = "error-message";
    message.textContent = error.message;
}

async function loadProfile() {
    const token = sessionStorage.getItem("access_token");
    if(!token) {
        window.location.replace("login.html");
        return;
    }

    try {
        const user = await apiRequest("/users/me");
        fullName.value = user.full_name;
        email.value = user.email;

        createdAt.value = new Date(user.created_at).toLocaleDateString("en-IN");
        message.textContent = "";
        form.hidden = false;
    }

    catch(error) {
        handleError(error);
    }
}

loadProfile();

form.addEventListener("submit", async function (event) {

    event.preventDefault();

    const name = fullName.value.trim();

    if(name.length < 2 || name.length > 50) {
        message.className = "error-message";
        message.textContent = "Name Must Contain 2 to 50 Characters.";
        return;
    }

    try {
        button.disabled = true;
        button.textContent = "Saving...";
        message.textContent = "";

        const data = {
            full_name:name
        };
    
        const user = await apiRequest("/users/me", "PATCH", data);
        fullName.value = user.full_name;
        message.className = "success-message";
        message.textContent = "Profile Updated Successfully.";
    }

    catch(error) {
        handleError(error);
    }

    finally {
        button.disabled = false;
        button.textContent = "Save Changes";
    }
    
});