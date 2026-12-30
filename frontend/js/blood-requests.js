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

const requestList = document.getElementById("requestList");
const requestListMessage = document.getElementById("requestListMessage");
const requestFormTitle = document.getElementById("requestFormTitle");
const resetButton = document.getElementById("resetButton");

let editingRequestId = null;
let isSaving = false;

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
    
    editingRequestId = null;
    requestFormTitle.textContent = "Create Blood Request";
    requestButton.textContent = "Create Request";
    resetButton.textContent = "Reset";
    requestButton.disabled = true;

});

const requestPagination = document.getElementById("requestPagination");
const previousRequestPage = document.getElementById("previousRequestPage");
const nextRequestPage = document.getElementById("nextRequestPage");
const requestPageNumber = document.getElementById("requestPageNumber");
let currentRequestPage = 1;
const requestLimit = 6;

let requestLoadId = 0;


if (token) {
    loadStates();
    loadMyRequests();
}

requestForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if(requestButton.disabled || isSaving) return;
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
    isSaving = true;
    controls.forEach(control => control.disabled = true);
    const isEditing = editingRequestId !== null;
    if (isEditing) {
        requestButton.textContent = "Saving....";
        await apiRequest(`/blood-requests/${editingRequestId}`, "PATCH", data);
    } 
    else {
        requestButton.textContent = "Creating...";
        await apiRequest("/blood-requests", "POST", data);
    }
    requestForm.reset();
    message.className = "success-message";
    message.textContent = isEditing ? "Blood request updated successfully." : "Blood request created successfully.";
    await loadMyRequests(isEditing ? currentRequestPage:1);
    }
    catch(error) {
        console.error(error);
        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        message.className = "error-message";
        message.textContent = error.message || "Unable to save blood request.";

    } 
    finally {
        isSaving = false;
        controls.forEach(control => control.disabled = false);
        requestButton.textContent = editingRequestId ? "Save Changes" : "Create Request";
        districtSelect.disabled = !stateSelect.value;
        requestButton.disabled = !districtSelect.value;
    }
    });

function formatRequestDate(date) {
    if(!date) return "Not Specified";
    const [year, month, day] = date.split("-");
    return `${day}/${month}/${year}`;
}

function createRequestDetail(label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    paragraph.append(strong, document.createTextNode(String(value)));
    return paragraph;
}

function createRequestBadge(label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    const badge = document.createElement("span");
    strong.textContent = `${label}: `;
    badge.className = `request-badge badge-${value.toLowerCase()}`;
    badge.textContent = value;
    paragraph.append(strong, badge);
    return paragraph;
}

function displayMyRequests(requests) {
    requestList.replaceChildren();
    requests.forEach(request => {
        const card = document.createElement("article");
        card.className = "card request-item";
        card.dataset.id = request.id;
        const heading = document.createElement("h3");
        heading.textContent = request.patient_name;
        card.append(heading,
            createRequestDetail("Blood Group", request.blood_group),
            createRequestDetail("Units Required", request.units_required),
            createRequestDetail("Hospital", request.hospital_name),
            createRequestDetail("Contact", request.phone),
            createRequestDetail("State", request.state),
            createRequestDetail("District", request.district),
            createRequestDetail("Required Date", formatRequestDate(request.required_date)),
            createRequestBadge("Urgency", request.urgency),
            createRequestBadge("Status", request.status)
        );
        if (request.status === "Active") {
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "btn btn-outline";
            editButton.textContent = "Edit Request";
            editButton.addEventListener("click", function() {
                editBloodRequest(request);
            });
            card.appendChild(editButton);
            const fulfillButton = document.createElement("button");
            fulfillButton.type = "button";
            fulfillButton.className = "btn btn-fulfill";
            fulfillButton.textContent = "Mark as Fulfilled"
            fulfillButton.addEventListener("click", function () {
                fulfillBloodRequest(request, fulfillButton);
            });
            card.appendChild(fulfillButton);
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "btn btn-danger";
            deleteButton.textContent = "Delete Request";
            deleteButton.addEventListener("click", function () {
                deleteBloodRequest(request, deleteButton);
            });
            card.appendChild(deleteButton);
        }
        requestList.appendChild(card);
    });
}

async function loadMyRequests(page = currentRequestPage) {
    const loadId = ++requestLoadId;
    requestList.replaceChildren();
    requestPagination.hidden = true;
    requestListMessage.className = "";
    requestListMessage.textContent = "Loading your Requests....";

    try {
        const requests = await apiRequest(`/blood-requests/me?page=${page}&limit=${requestLimit}`);
        if (loadId !== requestLoadId) return;
        if (!requests.length && page > 1) {
            return loadMyRequests(page - 1);
        }
        currentRequestPage = page;
        if (!requests.length) {
            requestListMessage.textContent = "You have not Created any Blood Requests yet.";
            return;
        }
        let hasNextPage = false;
        if (requests.length === requestLimit) {
            const nextRecord = await apiRequest(`/blood-requests/me?page=${page * requestLimit + 1}&limit=1`);
            if (loadId !== requestLoadId) return;
            hasNextPage = nextRecord.length > 0;
        }
        requestListMessage.textContent = "";
        displayMyRequests(requests);
        requestPageNumber.textContent = `Page ${page}`;
        previousRequestPage.disabled = page === 1;
        nextRequestPage.disabled = !hasNextPage;
        requestPagination.hidden = page === 1 && !hasNextPage;
    } 
    catch(error) {
        if (loadId !== requestLoadId) return;
        console.error(error);
        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        requestListMessage.className = "error-message";
        requestListMessage.textContent = "Unable to Load your Blood Requests.";
    }
}

async function editBloodRequest(request) {
    if (isSaving || stateSelect.disabled) return;
    editingRequestId = request.id;

    requestFormTitle.textContent = "Edit Blood Request";
    requestButton.textContent = "Save Changes";
    resetButton.textContent = "Cancel";

    message.textContent = "";
    message.className = "";
    document.getElementById("patientName").value = request.patient_name;
    document.getElementById("bloodGroup").value = request.blood_group;
    document.getElementById("unitsRequired").value = request.units_required;
    document.getElementById("hospitalName").value =request.hospital_name;
    document.getElementById("phone").value = request.phone;
    document.getElementById("urgency").value = request.urgency;

    requiredDate.min = getTodayDate();
    requiredDate.value = request.required_date;

    stateSelect.value = request.state;

    const requestId = ++districtRequest;

    resetDistricts();

    requestFormTitle.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    try {
        const districts = await apiRequest(`/districts/${encodeURIComponent(request.state)}`);
        if (requestId !== districtRequest) return;

        districts.forEach(district => {
            districtSelect.add(new Option(district, district));
        });
        districtSelect.disabled = false;
        districtSelect.value = request.district;
        requestButton.disabled = !districtSelect.value;
    } 
    catch(error) {
        if (requestId !== districtRequest) return;
        console.error(error);
        message.className = "error-message";
        message.textContent = "Unable to Load Districts.";
    }
}

async function fulfillBloodRequest(request, button) {
    if (isSaving) return;
    if (editingRequestId !== null) {
        requestListMessage.className = "error-message";
        requestListMessage.textContent = "Save or Cancel your Current Edit First.";
        return;
    }
    const confirmed = window.confirm(`Mark the Blood Request for ${request.patient_name} as fulfilled? You Cannot Edit it Afterwards.`);
    if (!confirmed) return;
    try {
        isSaving = true;
        button.disabled = true;
        button.textContent = "Updating...";
        requestListMessage.textContent = "";
        await apiRequest(`/blood-requests/${request.id}/fulfill`, "PATCH");
        await loadMyRequests();
        if (!requestListMessage.classList.contains("error-message")) {
            requestListMessage.className = "success-message";
            requestListMessage.textContent = "Blood Request marked as Fulfilled Successfully.";
        }
    } 
    catch (error) {
        console.error(error);
        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        requestListMessage.className = "error-message";
        requestListMessage.textContent = error.message || "Unable to Update Request Status.";
    } 
    finally {
        isSaving = false;
        button.disabled = false;
        button.textContent = "Mark as Fulfilled";
    }
}

async function deleteBloodRequest(request, button) {
    if (isSaving) return;
    if (editingRequestId !== null) {
        requestListMessage.className = "error-message";
        requestListMessage.textContent = "Save or Cancel your Current edit first.";
        return;
    }
    const confirmed = window.confirm(`Delete the blood request for ${request.patient_name}? This Action cannot be Undone.`);

    if (!confirmed) return;
    try {
        isSaving = true;
        button.disabled = true;
        button.textContent = "Deleting....";
        await apiRequest(`/blood-requests/${request.id}`, "DELETE");
        await loadMyRequests();
        if (!requestListMessage.classList.contains("error-message")) {
            requestListMessage.className = "success-message";
            requestListMessage.textContent = "Blood Request Deleted Successfully.";
        }
    } 
    catch(error) {
        console.error(error);
        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        requestListMessage.className = "error-message";
        requestListMessage.textContent = error.message || "Unable to Delete Blood Request.";
    } 
    finally {
        isSaving = false;
        button.disabled = false;
        button.textContent = "Delete Request";
    }
}

previousRequestPage.addEventListener("click", function () {
    if (isSaving || currentRequestPage <= 1) return;
    loadMyRequests(currentRequestPage - 1);
});

nextRequestPage.addEventListener("click", function () {
    if (isSaving || nextRequestPage.disabled) return;
    loadMyRequests(currentRequestPage + 1);
});