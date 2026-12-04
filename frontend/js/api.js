
/*
 * All API calls go through this module.
 * Automatically attaches JWT token and handles errors centrally.
 */

const API_BASE = 'http://localhost:3000/api';

async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('sms_token');

    const config = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...(options.headers || {})
        }
    };

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, config);

        // Handle expired or missing authentication.
        if (response.status === 401) {
            localStorage.removeItem('sms_token');
            window.location.href = '/index.html';
            return;
        }

        // Read the response as text first so HTML responses
        // do not cause an unhelpful JSON parsing error.
        const responseText = await response.text();
        const contentType = response.headers.get('content-type') || '';

        let data;

        if (responseText.trim() === '') {
            data = {};
        } else {
            try {
                data = JSON.parse(responseText);
            } catch {
                console.error(
                    `Expected JSON from ${API_BASE}${endpoint}.`,
                    `HTTP status: ${response.status}`,
                    `Content-Type: ${contentType}`,
                    'Response preview:',
                    responseText.slice(0, 500)
                );

                throw new Error(
                    `The API returned HTML or invalid JSON for ${endpoint}. ` +
                    `Check the backend URL and route. HTTP ${response.status}.`
                );
            }
        }

        if (!response.ok) {
            throw new Error(
                data.error ||
                data.message ||
                `HTTP ${response.status}`
            );
        }

        return data;

    } catch (err) {
        console.error(`API error [${endpoint}]:`, err);

        if (typeof showToast === 'function') {
            showToast(err.message, 'error');
        }

        throw err;
    }
}

// Convenience wrappers.
const api = {
    get: (url) => apiFetch(url),

    post: (url, body) =>
        apiFetch(url, {
            method: 'POST',
            body: JSON.stringify(body)
        }),

    put: (url, body) =>
        apiFetch(url, {
            method: 'PUT',
            body: JSON.stringify(body)
        }),

    delete: (url) =>
        apiFetch(url, {
            method: 'DELETE'
        }),

    patch: (url, body) =>
        apiFetch(url, {
            method: 'PATCH',
            body: JSON.stringify(body)
        })
};

// Make the API helper accessible to other frontend scripts.
window.api = api;

// Toast notification helper.
function showToast(message, type = 'info') {
    const toast = document.createElement('div');

    toast.className = `toast toast--${type}`;
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast--show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('toast--show');

        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3500);
}
