

const registerForm = document.getElementById('registerForm');

if (registerForm) {
    registerForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const password = document.getElementById('password').value;

        const comfirmPassword = document.getElementById('confirmPassword').value;

        const message = document.getElementById('formMessage');


        if (password !== comfirmPassword) {
            message.textContent = 'Passwords do not match.';
            message.style.color = '#dc2626';
            return;
        }


        message.textContent = 'Registration sucessfull';
        message.style.color = '#16834a';
    });
}


const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const message = document.getElementById('formMessage');

        if (!email || !password) {
            message.textContent = 'Please enter your email and password.';
            message.style.color = '#dc2626';
            return;
        }

        message.textContent = 'Form validation successful.';
        message.style.color = '#16834a';
    });
}