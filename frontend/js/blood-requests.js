const token = sessionStorage.getItem("access_token");
if (!token) {
    window.location.replace("login.html");
}
const requestForm = document.getElementById("requestForm");
const requestButton = document.getElementById("requestButton");
const message = document.getElementById("message");
const stateSelect = document.getElementById("state");
const districtSelect = document.getElementById("district");
const requiredDate = document.getElementById("requiredDate");

function getTodayDate() {
    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });

    const parts = formatter.formatToParts(new Date());
    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;

    return year + "-" + month + "-" + day;
}

requiredDate.min = getTodayDate();

async function loadStates() {
    try {
        stateSelect.disabled = true;
        const states = await apiRequest("/states");
        stateSelect.replaceChildren(new Option("Select State", ""));
        states.forEach(state => {
            stateSelect.add(new Option(state, state));
        });
        stateSelect.disabled = false;
    } 
    catch(error) {
        console.error(error);
        message.className = "error-message";
        message.textContent = "Unable to load states, Please refresh.";
    }
}

function resetDistricts() {
    districtSelect.replaceChildren(new Option("Select District", ""));
    districtSelect.disabled = true;
    requestButton.disabled = true;
}

districtSelect.addEventListener("change", function () {
    requestButton.disabled = ! districtSelect.value;
});

let districtRequest = 0;
stateSelect.addEventListener("change", async function () {
    const state = stateSelect.value;
    const requestId = ++districtRequest;

    resetDistricts();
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

        if (requestId !== districtRequest) {
            return;
        }

        console.error(error);

        message.className = "error-message";
        message.textContent = "Unable to load Districts, Please try again.";
    }
});

requestForm.addEventListener("reset", function() {
    districtRequest++;
    resetDistricts();
    message.textContent = "";
    message.className = "";
    requiredDate.min = getTodayDate();
});

if (token) {
    loadStates();
}

requestForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (requestButton.disabled) return;
    message.textContent = "";
    message.className = "error-message";

    const patientName = document.getElementById("patientName").value.trim();
    const bloodGroup = document.getElementById("bloodGroup").value;
    const unitsRequired = document.getElementById("unitsRequired").valueAsNumber;
    const hospitalName = document.getElementById("hospitalName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const urgency = document.getElementById("urgency").value;
    const state = stateSelect.value;
    const district = districtSelect.value;
    const date = requiredDate.value;

    if (patientName.length < 2 || patientName.length > 100) {
        message.textContent = "Enter a Valid Patient Name.";
        return;
    }

    if (!Number.isInteger(unitsRequired) || unitsRequired < 1) {
        message.textContent = "Enter a Valid Number of Units.";
        return;
    }

    if (hospitalName.length < 3 || hospitalName.length > 150) {
        message.textContent = "Enter a Valid Hospital Name.";
        return;
    }

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
        message.textContent = "Enter a Valid Mobile Number.";
        return;
    }
    
    if (!date || date < getTodayDate()) {
        message.textContent = "Required Date cannot be in the Past.";
        return;
    }
    
    if (!bloodGroup || !state || !district || !urgency) {
        message.textContent = "Please select all Required Fields.";
        return;
    }
    const data = {
        patient_name: patientName,
        blood_group: bloodGroup,
        units_required: unitsRequired,
        hospital_name: hospitalName,
        phone: phone,
        required_date: date,
        state: state,
        district: district,
        urgency: urgency
    };

    const controls = Array.from(requestForm.elements).filter(control => !control.disabled);
    try {
        controls.forEach(control => control.disabled = true);
        requestButton.textContent = "Creating....";
        await apiRequest("/blood-requests", "POST", data);
        requestForm.reset();
        message.className = "success-message";
        message.textContent = "Blood request created successfully.";
    } 
    catch(error) {
        console.error(error);

        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        message.className = "error-message";
        message.textContent = error.message || "Unable to create Blood Request.";
    } 
    finally {
        controls.forEach(control => control.disabled = false);
        requestButton.textContent = "Create Request";
        districtSelect.disabled = !stateSelect.value;
        requestButton.disabled = !districtSelect.value;
    }
});
