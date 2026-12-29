const form = document.getElementById("donorForm");
const message = document.getElementById("message");
const button = form.querySelector("button");

const stateSelect = document.getElementById("state");
const districtSelect = document.getElementById("district");

const pageTitle = document.getElementById("pageTitle");
const pageDescription = document.getElementById("pageDescription");
const donorDetails = document.getElementById("donorDetails");
const availabilityButton = document.getElementById("availabilityButton");

const editButton = document.getElementById("editButton");
const cancelButton = document.getElementById("cancelButton");
const removeDonorButton = document.getElementById("removeDonorButton")

let isEditing = false;

let currentDonor = null;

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

function formatDate(date) {
    if(!date) {
        return "Not Provided";
    }
    const [year, month, day] = date.split("-");
    return day + "/" + month + "/" + year;
}

function displayDonorProfile(donor) {
    currentDonor = donor;
    pageTitle.textContent = "My Donor Profile"
    pageDescription.textContent = "View and Manage your Donor Details"
    document.getElementById("displayBloodGroup").textContent = donor.blood_group;
    document.getElementById("displayGender").textContent = donor.gender;
    document.getElementById("displayDob").textContent = formatDate(donor.date_of_birth);
    document.getElementById("displayPhone").textContent = donor.phone;
    document.getElementById("displayState").textContent = donor.state;
    document.getElementById("displayDistrict").textContent = donor.district;
    document.getElementById("displayLastDonation").textContent = formatDate(donor.last_donation_date);
    const availability = document.getElementById("displayAvailability");
    availability.textContent = donor.is_available ? "Available" : "Unavailable";
    availability.className = donor.is_available ? "status-available" : "status-unavailable";
    document.getElementById("displayContact").textContent = donor.share_contact ? "Enabled" : "Disabled";
    availabilityButton.textContent = donor.is_available ? "Mark as Unavailable" : "Mark as Available";
    message.textContent = "";
    form.hidden = true;
    donorDetails.hidden = false;
}

async function initializeDonorProfile() {
    const token = sessionStorage.getItem("access_token");

    if(!token) {
        window.location.replace("login.html");
        return;
    }

    message.textContent = "Loading Donor Profile....";

    try {
        const donor = await apiRequest("/donors/me");
        displayDonorProfile(donor);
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

    if (isEditing) {

    const updatedData = {
        phone: phone,
        state: state,
        district: district,
        last_donation_date: lastDonationDate || null,
        share_contact: shareContact
    };

    try {
        button.disabled = true;
        cancelButton.disabled = true;
        button.textContent = "Saving...";

        const updatedDonor = await apiRequest(
            "/donors/me",
            "PATCH",
            updatedData
        );

        isEditing = false;
        cancelButton.hidden = true;

        displayDonorProfile(updatedDonor);

        message.className = "success-message";
        message.textContent =
            "Donor profile updated successfully.";

    } catch (error) {
        console.error(error);

        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }

        message.className = "error-message";
        message.textContent = error.message;

    } finally {
        button.disabled = false;
        cancelButton.disabled = false;
        button.textContent = "Save Changes";
    }

    return;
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

availabilityButton.addEventListener("click", async function () {

    if (!currentDonor || availabilityButton.disabled) {
        return;
    }

    const newAvailability = !currentDonor.is_available;

    try {
        availabilityButton.disabled = true;
        availabilityButton.textContent = "Updating...";

        message.textContent = "";

        const updatedDonor = await apiRequest(
            "/donors/me/availability",
            "PATCH",
            {
                is_available: newAvailability
            }
        );

        displayDonorProfile(updatedDonor);

        message.className = "success-message";
        message.textContent = "Availability updated successfully.";

    } catch (error) {

        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }

        message.className = "error-message";
        message.textContent = error.message;

        availabilityButton.textContent =
            currentDonor.is_available
                ? "Mark as Unavailable"
                : "Mark as Available";

    } finally {
        availabilityButton.disabled = false;
    }
});

editButton.addEventListener("click", async function () {
    if(!currentDonor || availabilityButton.disabled) {
        return;
    }

    try {
        editButton.disabled = true;
        availabilityButton.disabled = true;
        editButton.textContent = "Loading....";
        message.textContent = "";
        await loadStates();
        stateSelect.value = currentDonor.state;
        const districts = await apiRequest("/districts/" + encodeURIComponent(currentDonor.state));
        districtSelect.replaceChildren(new Option("Select District", ""));
        districts.forEach(district => {
            districtSelect.add(new Option(district, district));
        });

        districtSelect.disabled = false;
        districtSelect.value = currentDonor.district;
        document.getElementById("bloodGroup").value = currentDonor.blood_group;
        document.getElementById("gender").value = currentDonor.gender;
        document.getElementById("dateOfBirth").value = currentDonor.date_of_birth;
        document.getElementById("phone").value = currentDonor.phone;
        document.getElementById("lastDonationDate").value = currentDonor.last_donation_date;
        document.getElementById("shareContact").checked = currentDonor.share_contact === true;
        document.getElementById("isAvailable").checked = currentDonor.is_available;

        document.getElementById("bloodGroup").disabled = true;
        document.getElementById("gender").disabled = true;
        document.getElementById("dateOfBirth").disabled = true;
        document.getElementById("isAvailable").disabled = true;
        isEditing = true;
        pageTitle.textContent = "Edit Donor Profile";
        pageDescription.textContent = "Update you Donor Information";
        button.textContent = "Save Changes";
        button.disabled = false;
        cancelButton.hidden = false;
        donorDetails.hidden = true;
        form.hidden = false;
    }
    catch(error) {
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        message.className = "error-message";
        message.textContent = "Unable to load Donor Details";
    }
    finally {
        editButton.disabled = false;
        availabilityButton.disabled = false;
        editButton.textContent = "Edit Profile";
    }
});

cancelButton.addEventListener("click", function() {
    districtRequest++;
    isEditing = false;
    form.reset();
    cancelButton.hidden = true;
    displayDonorProfile(currentDonor);
});

removeDonorButton.addEventListener("click", async function () {
    if(!currentDonor || removeDonorButton.disabled || editButton.disabled || availabilityButton.disabled) {
        return;
    }
    const confirmed = window.confirm("Are you sure want to remove your Donor Account?\n\n" + "Your Donor details will be permanently Removed.\n" + "Your BloodLink Account will remain active.");

    if(!confirmed) {
        return;
    }

    try {
        removeDonorButton.disabled = true;
        editButton.disabled = true;
        availabilityButton.disabled = true;
        removeDonorButton.textContent = "Removing....";
        message.textContent = "";
        await apiRequest("/donors/me", "DELETE");
        currentDonor = null;
        donorDetails.hidden = true;
        pageTitle.textContent = "Donor Registration Removed";
        pageDescription.textContent = "";
        message.className = "success-message";
        message.textContent = "Your Donor Account has been removed Successfully.";
        setTimeout(function() {
            window.location.replace("dashboard.html");
        }, 2000);
    }
    catch(error) {
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        message.className = "error-message";
        message.textContent = error.message;
        removeDonorButton.disabled = false;
        editButton.disabled = false;
        availabilityButton.disabled = false;
        removeDonorButton.textContent = "Remove Donor Account";
    }
});