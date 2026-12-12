const API_BASE_URL = 'https://formpay-api.onrender.com/api';

const DASHBOARD_URL = 'dashboard.html';

// Display messages consistently.
function showMessage(messageElement, text, isError = false) {
    messageElement.textContent = text;
    messageElement.style.color = isError ? '#dc2626' : '#16834a';
}

// Send requests to the FormPay backend.
async function apiRequest(endpoint, data) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(data)
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.message || 'Something went wrong. Please try again.');
    }

    return result;
}

// REGISTRATION
const registerForm = document.getElementById('registerForm');

if (registerForm) {
    registerForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const fullName = document.getElementById('fullName').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const message = document.getElementById('formMessage');
        const button = registerForm.querySelector('button[type="submit"]');

        if (password !== confirmPassword) {
            showMessage(message, 'Passwords do not match.', true);
            return;
        }

        if (password.length < 8) {
            showMessage(message, 'Password must contain at least 8 characters.', true);
            return;
        }

        button.disabled = true;
        button.textContent = 'Creating account...';

        try {
            await apiRequest('/auth/register', {
                fullName,
                email,
                password
            });

            // Log in immediately after registration to establish the session.
            await apiRequest('/auth/login', {
                email,
                password
            });

            showMessage(message, 'Registration successful! Redirecting...');

            window.location.href = DASHBOARD_URL;

        } catch (error) {
            showMessage(message, error.message, true);
            button.disabled = false;
            button.textContent = 'Create Account';
        }
    });
}

// LOGIN
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const message = document.getElementById('formMessage');
        const button = loginForm.querySelector('button[type="submit"]');

        button.disabled = true;
        button.textContent = 'Logging in...';

        try {
            await apiRequest('/auth/login', {
                email,
                password
            });

            showMessage(message, 'Login successful! Redirecting...');

            window.location.href = DASHBOARD_URL;

        } catch (error) {
            showMessage(message, error.message, true);
            button.disabled = false;
            button.textContent = 'Log In';
        }
    });
}