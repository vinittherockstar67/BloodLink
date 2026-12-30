const token = sessionStorage.getItem("access_token");
if (!token) {
    window.location.replace("login.html");
}
const form = document.getElementById("activeRequestForm");
const bloodGroup = document.getElementById("bloodGroup");
const urgency = document.getElementById("urgency");
const stateSelect = document.getElementById("state");
const districtSelect = document.getElementById("district");
const searchButton = document.getElementById("searchButton");
const filterMessage = document.getElementById("filterMessage");

const requestList = document.getElementById("requestList");
const message = document.getElementById("requestListMessage");

const pagination = document.getElementById("requestPagination");
const previousPage = document.getElementById("previousPage");
const nextPage = document.getElementById("nextPage");
const pageNumber = document.getElementById("pageNumber");

let currentPage = 1;
const limit = 6;

let districtRequest = 0;
let searchRequest = 0;
let appliedFilters = new URLSearchParams();

async function loadStates() {
    stateSelect.disabled = true;

    try {
        const states = await apiRequest("/states");
        states.forEach(state => {
            stateSelect.add(new Option(state, state));
});
        stateSelect.disabled = false;
    }
    catch (error) {
        console.error(error);
        filterMessage.className = "error-message";
        filterMessage.textContent = "Unable to Load States.";
    }
}

function resetDistricts() {
    districtSelect.replaceChildren(new Option("All Districts", ""));
    districtSelect.disabled = true;
}
stateSelect.addEventListener("change", async function () {
    const state = stateSelect.value;
    const requestId = ++districtRequest;
    resetDistricts();
    filterMessage.textContent = "";
    if (!state) return;
    try {
        const districts = await apiRequest(`/districts/${encodeURIComponent(state)}`);
        if (requestId !== districtRequest) return;
        districts.forEach(district => {
            districtSelect.add(new Option(district, district));
        });
        districtSelect.disabled = false;
    } 
    catch(error) {
        if (requestId !== districtRequest) return;
        console.error(error);
        filterMessage.className = "error-message";
        filterMessage.textContent = "Unable to Load Districts.";
    }
});

function formatRequestDate(date) {
    if (!date) return "Not specified";
    const [year, month, day] = date.split("-");
    return `${day}/${month}/${year}`;
}

function createDetail(label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    paragraph.append(strong, document.createTextNode(String(value)));
    return paragraph;
}

function createBadge(label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    const badge = document.createElement("span");
    strong.textContent = `${label}: `;
    badge.className =`request-badge badge-${value.toLowerCase()}`;
    badge.textContent = value;
    paragraph.append(strong, badge);
    return paragraph;
}

function displayActiveRequests(requests) {
    requestList.replaceChildren();

    requests.forEach(request => {
        const card = document.createElement("article");
        card.className = "card request-item";
        const heading = document.createElement("h3");
        heading.className = "text-primary";
        heading.textContent =`${request.blood_group} Blood Required`;
        card.append(heading,
            createDetail("Units Required", request.units_required),
            createDetail("Hospital", request.hospital_name),
            createDetail("State", request.state),
            createDetail("District", request.district),
            createDetail("Required Date", formatRequestDate(request.required_date)),
            createBadge("Urgency", request.urgency),
            createBadge("Status", request.status));
        requestList.appendChild(card);
    });
}

async function loadActiveRequests(page = 1) {
    const requestId = ++searchRequest;
    requestList.replaceChildren();
    pagination.hidden = true;
    message.className = "";
    message.textContent = "Loading Blood Requests....";
    searchButton.disabled = true;
    searchButton.textContent = "Searching....";

    try {
        const params = new URLSearchParams(appliedFilters);
        params.set("page", page);
        params.set("limit", limit);
        const requests = await apiRequest(`/blood-requests?${params.toString()}`);

        if (requestId !== searchRequest) return;

        if (!requests.length && page > 1) {
            return loadActiveRequests(page - 1);
        }
        currentPage = page;

        if (!requests.length) {
            message.textContent = "No Active Blood Requests Found.";
            return;
        }
        let hasNextPage = false;
        if (requests.length === limit) {
            const nextParams = new URLSearchParams(appliedFilters);
            nextParams.set("page", page * limit + 1);
            nextParams.set("limit", 1);
            const nextRecord = await apiRequest(`/blood-requests?${nextParams.toString()}`);
            if (requestId !== searchRequest) return;
            hasNextPage = nextRecord.length > 0;
        }

        displayActiveRequests(requests);
        message.className = "success-message";
        message.textContent = `${requests.length} Request${requests.length === 1 ? "" : "s"} Found on this Page.`;
        pageNumber.textContent = `Page ${page}`;
        previousPage.disabled = page === 1;
        nextPage.disabled = !hasNextPage;
        pagination.hidden =
            page === 1 && !hasNextPage;
    }
    catch(error) {
        if (requestId !== searchRequest) return;
        console.error(error);
        if (error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }
        message.className = "error-message";
        message.textContent = error.message || "Unable to Load Blood Requests.";
    }
    finally {
        if (requestId === searchRequest) {
            searchButton.disabled = false;
            searchButton.textContent = "Search Requests";
        }
    }
}

form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (searchButton.disabled) return;
    appliedFilters = new URLSearchParams();
    if (bloodGroup.value) {
        appliedFilters.set("blood_group", bloodGroup.value);
    }
    if (urgency.value) {
        appliedFilters.set("urgency", urgency.value);
    }
    if (stateSelect.value) {
        appliedFilters.set("state", stateSelect.value);
    }
    if (districtSelect.value) {
        appliedFilters.set("district", districtSelect.value);
    }
    loadActiveRequests(1);
});

form.addEventListener("reset", function () {
    districtRequest++;
    resetDistricts();
    filterMessage.textContent = "";
    filterMessage.className = "";
    appliedFilters = new URLSearchParams();
    loadActiveRequests(1);
});

previousPage.addEventListener("click", function () {
    if (currentPage <= 1 || searchButton.disabled) return;
    loadActiveRequests(currentPage - 1);
});
nextPage.addEventListener("click", function () {
    if (nextPage.disabled || searchButton.disabled) return;
    loadActiveRequests(currentPage + 1);
});

if (token) {
    loadStates();
    loadActiveRequests();
}