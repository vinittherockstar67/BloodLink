const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const button = form.querySelector("button");
form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const email=document.getElementById("email").value.trim();
    const password=document.getElementById("password").value;
    const user={
        email:email,
        password:password
    };

    try {
        button.disabled=true;
        button.textContent="Logging In.....";
        message.textContent="";
        sessionStorage.removeItem("access_token");
        const result = await apiRequest("/login", "POST", user);
        if(!result.access_token){
            throw new Error("Access Token Missing")
        }
        sessionStorage.setItem("access_token",result.access_token);
        const profile = await apiRequest("/users/me");
        message.className="success-message";
        message.textContent="Welcome, "+profile.full_name;
        form.reset();
    }
    catch (error) {
        sessionStorage.removeItem("access_token");
        message.className="error-message";
        message.textContent=error.message;
    }
    finally {
        button.disabled=false;
        button.textContent="Login";
    }

});