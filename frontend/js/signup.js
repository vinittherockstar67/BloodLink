const form = document.getElementById("signupForm");
const message = document.getElementById("message");
const button = form.querySelector("button");
form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    message.className = "error-message";

    if(fullName.length<2) {
        message.textContent="Enter a Valid Full Name";
        return;
    }
    if(password!=confirmPassword) {
        message.textContent="Passwords do not Match.";
        return;
    }

    if(new TextEncoder().encode(password).length > 72) {
        message.textContent = "Password Cannot Excced 72 Bytes."
        return;
    }
    const user = {
        full_name:fullName,
        email:email,
        password:password,
        confirm_password:confirmPassword
    };

    try {
        button.disabled =true;
        button.textContent="Creating Account....";
        message.textContent="";
        await apiRequest("/signup","POST",user);
        message.className="success-message";
        message.textContent="Account Created Successfully.";
        form.reset();
    }
    catch(error){
        message.className="error-message";
        message.textContent=error.message;
    }
    finally {
        button.disabled = false;
        button.textContent="Create Account";
    }
});