const token = sessionStorage.getItem("access_token");
if(!token) {
    window.location.replace("login.html");
}
const searchForm = document.getElementById("searchForm");
const bloodGroup = document.getElementById("bloodGroup");
const stateSelect = document.getElementById("state");
const districtSelect = document.getElementById("district");
const searchButton = document.getElementById("searchButton");
const resetButton = document.getElementById("resetButton");
const message = document.getElementById("message");
const resultsSection = document.getElementById("resultsSection");
const donorList = document.getElementById("donorList");
const pagination = document.getElementById("pagination");
const prevButton = document.getElementById("prevButton");
const nextButton = document.getElementById("nextButton");
const pageNumber = document.getElementById("pageNumber");

let currentPage = 1;
const limit = 6;

async function loadStates() {
    try {
    stateSelect.disabled = true;
    const states = await apiRequest("/states");
    stateSelect.replaceChildren(new Option("All States", ""));
    states.forEach(state => {
        stateSelect.add(new Option(state, state));
    });
    stateSelect.disabled = false;
    searchButton.disabled = false;
    }
    catch(error) {
        console.error(error);
        message.className = "error-message";
        message.textContent = "Unable to load States, Please Refresh....";
    }
}

function resetDistricts() {
    districtSelect.replaceChildren(new Option("All Districts", ""));
    districtSelect.disabled = true;
}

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
        if(requestId !== districtRequest) {
            return;
        }
        districts.forEach(districts => {
            districtSelect.add(new Option(districts, districts));
        });

        districtSelect.disabled = false;
    }
    catch (error) {
        if(requestId !== districtRequest) {
            return;
        }
        console.error(error);
        message.className = "error-message";
        message.textContent = "Unable to load Districts, Please Select the State Again.";
    }
});

searchForm.addEventListener("reset", function() {
    districtRequest++;
    searchRequest++;
    searchButton.disabled = stateSelect.disabled;
    searchButton.textContent = "Search Donors";
    message.className = "";
    resetDistricts();
    currentPage = 1;
    message.textContent = "";
    donorList.replaceChildren();
    resultsSection.hidden = true;
    pagination.hidden = true;
    pageNumber.textContent = "Page 1";
});

if(token) {
    loadStates();
}

let searchRequest = 0;
async function searchDonors() {
    const requestId = ++searchRequest;

    try {
        searchButton.disabled = true;
        searchButton.textContent = "Searching....";
        message.textContent = "";
        message.className = "";
        donorList.replaceChildren();
        resultsSection.hidden = true;
        pagination.hidden = true;
        const params = new URLSearchParams();
        if (bloodGroup.value) {
            params.set("blood_group", bloodGroup.value);
        }

        if(bloodGroup.value) {
            params.set("blood_group", bloodGroup.value);
        }
        if (stateSelect.value) {
            params.set("state", stateSelect.value);
        }
        if (districtSelect.value) {
            params.set("district", districtSelect.value);
        }
        params.set("page", currentPage);
        params.set("limit", limit);

        const donors = await apiRequest("/donors?" + params.toString());
        if(requestId !== searchRequest) {
            return;
        }
        if(donors.length === 0) {
            message.textContent = "No Available donors found for the Selected Filters";
            return;
        }
        disaplayDonors(donors);
        let hasNextPage = false;
        if(donors.length === limit) {
            const nextParams = new URLSearchParams(params);
            nextParams.set("page", currentPage * limit + 1);
            nextParams.set("limit", 1);
            const nextDonors = await apiRequest("/donors?" + nextParams.toString());
            if (requestId !== searchRequest) {
                return;
            }
            hasNextPage = nextDonors.length > 0;
        }
        updatePagination(hasNextPage);
        message.className = "success-message";
        message.textContent = donors.length === 1 ? "1 Donor Found on this Page." : donors.length + " Donors Found on this Page.";
    }
    catch (error) {
        if(requestId !== searchRequest) {
            return;
        }
        if(error.status === 401) {
            sessionStorage.removeItem("access_token");
            window.location.replace("login.html");
            return;
        }

        message.className = "error-message";
        message.textContent = error.message;
    }
    finally {
        if(requestId === searchRequest) {
            searchButton.disabled = false;
            searchButton.textContent = "Search Donors";
        }
    }
}

searchForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if(searchButton.disabled) {
        return;
    }
    currentPage = 1;
    await searchDonors();
});

function disaplayDonors(donors) {
    donorList.replaceChildren();
    donors.forEach(donor => {
        const card = document.createElement("article");
        card.className = "card donor-card";
        const badge = document.createElement("span");
        badge.className = "blood-badge";
        badge.textContent = donor.blood_group;
        const name = document.createElement("h3");
        name.textContent = donor.full_name;
        const location = document.createElement("p");
        location.className = "donor-location";
        location.textContent = donor.district + "," + donor.state;
        const phone = document.createElement("p");
        phone.className = "donor-phone";
        phone.textContent = donor.phone;

        const callButton = document.createElement("a");
        callButton.className = "btn btn-primary";
        callButton.textContent = "Call Donor";
        card.append(badge, name, location);
        if(/^[6-9][0-9]{9}$/.test(donor.phone)) {
            callButton.href = "tel:+91" + donor.phone;
            card.append(phone, callButton);
        }
        donorList.appendChild(card);
    });
    resultsSection.hidden = false;
}

function updatePagination(hasNextPage) {
    pageNumber.textContent = "page" + currentPage;
    prevButton.disabled = currentPage === 1;
    nextButton.disabled = !hasNextPage;
    pagination.hidden = currentPage === 1 && !hasNextPage;
}

prevButton.addEventListener("click", async function () {
    if(currentPage <=1 || searchButton.disabled) {
        return;
    }
    currentPage--;
    await searchDonors();
});

nextButton.addEventListener("click", async function () {
    if(nextButton.disabled || searchButton.disabled) {
        return;
    }
    currentPage++;
    await searchDonors();
});

function clearSearchResults() {
    searchRequest++;
    currentPage = 1;
    donorList.replaceChildren();
    resultsSection.hidden = true;
    pagination.hidden = true;
    pageNumber.textContent = "Page 1";
    searchButton.disabled = stateSelect.disabled;
    searchButton.textContent = "Search Donors";
    message.textContent = ""; 
}

bloodGroup.addEventListener("change", clearSearchResults);
stateSelect.addEventListener("change", clearSearchResults);
districtSelect.addEventListener("change", clearSearchResults);