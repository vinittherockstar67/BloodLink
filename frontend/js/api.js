// Backend  API URL
const API_URL = "http://localhost:8000";

// Common API Request
async function apiRequest(endpoint, method="GET", data = null) {
    const headers = {};
    const token = sessionStorage.getItem("access_token");
    if (token) {
        headers["Authorization"] = 'Bearer $ {token}';
    }
    const options = {
        method: method,
        headers: headers
    };

    if (data !=null) {
        headers["Content-Type"]="application/json";
        options.body=JSON.stringify(data);
    }

    const response = await fetch(API_URL + endpoint, options);
    if (response.status===204) {
        return null;
    }
    const result = await response.json();
    if (!response.ok){
        const detail = result.detail;

        if(Array.isArray(detail)){
            throw new Error(detail.map(error => error.msg).join(","));
        }
        throw new Error(detail || "Request Failed");
    }
    return result;
}