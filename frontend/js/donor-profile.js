const form = document.getElementById("donorForm");
const message = document.getElementById("message");
const button = form.querySelector("button");

const stateSelect = document.getElementById("state");
const districtSelect = document.getElementById("district");

async function loadStates() {
    const states = await apiRequest("/states");
    stateSelect.replaceChildren(new Option("Select State", ""));

    states.forEach(state => {
        stateSelect.add(new Option(state, state));
    });
}

let districtRequest = 0;
stateSelect.addEventListener("change", async function () {
    const state = stateSelect.value;
    const requestId = ++districtRequest;
    districtSelect.replaceChildren(new Option("Select District", ""));

    districtSelect.disabled=true;
    message.textContent = "";

    if (!state) {
        return;
    }

    try {
        const districts = await apiRequest("/districts/" + encodeURIComponent(state));

        if (requestId !== districtRequest) {
            return;
        }

        districts.forEach(district => {
            districtSelect.add(new Option(district, district));
        });

        districtSelect.disabled = false;
    }

    catch(error) {
        if(requestId !== districtRequest) {
            return;
        }

        message.className = "error-message";
        message.textContent = "unable to load districts, Please Select the State Again.";
    }
});

async function initializeDonorProfile() {
    const token = sessionStorage.getItem("access_token");

    if(!token) {
        window.location.replace("login.html");
        return;
    }

    message.textContent = "Loading Donor Profile....";

    try {
        await apiRequest("/donors/me");
        message.className = "success-message";
        message.textContent = "You are Already Registred as a Donor.";
    }
    catch(error) {
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html")
            return;
        }

        if (error.status === 404) {
            try {
                await loadStates();
                message.textContent = "";
                form.hidden = false;
                button.disabled=false;
            }
            catch(error) {
                console.error(error);
                message.className = "error-message";
                message.textContent = "Unable to Load States, Please Refresh."
            }
            return;
        }

        message.className = "error-message";
        message.textContent = "Unable to Load Donor Profile."
    }
}

initializeDonorProfile();

function calculateAge(dob, referenceDate) {
    const [year, month, day] = dob.split("-").map(Number);
    const [currentYear, currentMonth, currentDay] = referenceDate.split("-").map(Number);
    let age = currentYear -year;

    if(currentMonth < month || (currentMonth === month && currentDay < day))
    {
        age --;
    }
    return age;
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if(button.disabled) {
        return;
    }
    const bloodGroup = document.getElementById("bloodGroup").value;
    const gender = document.getElementById("gender").value;
    const dob = document.getElementById("dateOfBirth").value;
    const phone = document.getElementById("phone").value.trim();
    const state = stateSelect.value;
    const district = districtSelect.value;
    const lastDonationDate = document.getElementById("lastDonationDate").value;
    const isAvailable = document.getElementById("isAvailable").checked;
    const shareContact = document.getElementById("shareContact").checked;

    message.className = "error-message";
    message.textContent = "";

    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
    const age = calculateAge(dob, today);

    if(age < 18 || age > 65) {
        message.textContent = "Age must be between 18 and 65 Years.";
        return;
    }
    if (!/^[6-9][0-9]{9}$/.test(phone)) {
        message.textContent = "Enter a Valid 10 digit Mobile Number";
        return;
    }

    if(!state || !district || districtSelect.disabled) {
        message.textContent = "Please Select State and District.";
        return;
    }
    if (lastDonationDate) {
        if (lastDonationDate > today) {
            message.textContent = "Last Donation Date Cannot be Future.";
            return;
        }
        if (calculateAge(dob, lastDonationDate) < 18) {
            message.textContent = "Invalid Last Donation date for you age.";
            return;
        }
    }

    const data = {
        blood_group: bloodGroup,
        gender: gender,
        date_of_birth: dob,
        phone: phone,
        state: state,
        district: district,
        last_donation_date: lastDonationDate || null,
        is_available: isAvailable,
        share_contact: shareContact
    };

    try {
        button.disabled = true;
        button.textContent = "Registering....";
        await apiRequest("/donors", "POST", data);
        form.reset();
        form.hidden = true;
        message.className = "success-message";
        message.textContent = "Donor Registration Successfull"
        setTimeout(function () {
            window.location.replace("dashboard.html");
        }, 2000);
    }
    catch(error) {
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        if (error.status === 409) {
            form.hidden = true;
            message.textContent = "You are Already Registered as a Donor";
            return;
        }
        message.className = "error-message";
        message.textContent = error.message;
        button.disabled = false;
        button.textContent = "Register as a Donor";
    }
});