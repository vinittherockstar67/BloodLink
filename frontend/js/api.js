// Backend  API URL
const API_URL = "https://blood-link-pied.vercel.app";

// Common API Request
async function apiRequest(endpoint, method = "GET", data = null) {
    const headers = {};
    const token = sessionStorage.getItem("access_token");
    if (token) {
        headers["Authorization"] = "Bearer " + token;
    }
    const options = {
        method: method,
        headers: headers
    };

    if (data != null) {
        headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }

    const response = await fetch(API_URL + endpoint, options);
    if (response.status === 204) {
        return null;
    }
    const result = await response.json();
    if (!response.ok) {
        const detail = result.detail;
        const message = Array.isArray(detail) ? detail.map(error => error.msg).join(",") : detail || "Request Failed"
        const error = new Error(message);
        error.status = response.status;
        throw error;
    }
    return result;
}