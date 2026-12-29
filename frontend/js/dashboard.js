const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const message = document.getElementById("message");
const dashboard = document.getElementById("dashboardContent");

async function loadDashboard() {
    const token = sessionStorage.getItem("access_token");
    if(!token) {
        window.location.replace("login.html");
        return;
    }
    try {
        const user = await apiRequest("/users/me");
        userName.textContent = user.full_name;
        userEmail.textContent = user.email;
        message.textContent="";
        dashboard.hidden=false;
    }
    catch(error) {
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        message.className="error-message";
        message.textContent = "Unable to Load Profile, Please Refresh.";
    }
}

loadDashboard();

const logoutButton = document.getElementById("logoutButton");
logoutButton.addEventListener("click", async function () {
    try {
        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        await apiRequest("/logout", "POST");
    }
    catch(error) {
        if(error.status !== 401) {
            alert("Local Logout will be Continue"); // Server logout not confirm
        }
    }
    finally {
        sessionStorage.removeItem("access_token");
        window.location.replace("login.html");
    }
    
})