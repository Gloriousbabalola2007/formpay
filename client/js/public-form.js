
const API_URL = 'https://formpay-api.onrender.com/api/forms';

const params = new URLSearchParams(window.location.search);
const formId = params.get('id');
const isPreview = params.get('preview') === '1';

const formTitle = document.getElementById('formTitle');
const formDescription = document.getElementById('formDescription');
const formElement = document.getElementById('publicForm');
const fieldsContainer = document.getElementById('fieldsContainer');
const loadingMessage = document.getElementById('loadingMessage');
const formMessage = document.getElementById('formMessage');
const formStatus = document.getElementById('formStatus');
const submitButton = document.getElementById('submitButton');

let currentForm = null;

function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.style.color = isError ? '#d13c3c' : '#16834a';
}

function createField(field) {
    const group = document.createElement('div');
    group.className = 'field-group';

    if (field.type === 'checkbox') {
        const checkboxWrapper = document.createElement('div');
        checkboxWrapper.className = 'checkbox-group';

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = field._id;
        input.name = field._id;
        input.dataset.fieldId = field._id;
        input.required = Boolean(field.required);

        const label = document.createElement('label');
        label.htmlFor = field._id;
        label.textContent = field.label;

        if (field.required) {
            const required = document.createElement('span');
            required.className = 'required-mark';
            required.textContent = ' *';
            label.appendChild(required);
        }

        checkboxWrapper.append(input, label);
        group.appendChild(checkboxWrapper);

        return group;
    }

    const label = document.createElement('label');
    label.htmlFor = field._id;
    label.textContent = field.label;

    if (field.required) {
        const required = document.createElement('span');
        required.className = 'required-mark';
        required.textContent = ' *';
        label.appendChild(required);
    }

    let input;

    if (field.type === 'textarea') {
        input = document.createElement('textarea');
    } else if (field.type === 'select') {
        input = document.createElement('select');

        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Select an option';
        input.appendChild(placeholder);

        (field.options || []).forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option;
            optionElement.textContent = option;
            input.appendChild(optionElement);
        });
    } else {
        input = document.createElement('input');
        input.type = field.type;
    }

    input.id = field._id;
    input.name = field._id;
    input.dataset.fieldId = field._id;
    input.required = Boolean(field.required);

    group.append(label, input);

    return group;
}

function renderForm(form) {
    currentForm = form;

    document.title = `${form.title} | FormPay`;
    formTitle.textContent = form.title;
    formDescription.textContent = form.description || '';

    fieldsContainer.replaceChildren();

    form.fields.forEach(field => {
        fieldsContainer.appendChild(createField(field));
    });

    loadingMessage.hidden = true;
    formElement.hidden = false;

    if (isPreview) {
        formStatus.textContent = 'Preview mode — submissions are disabled.';
        submitButton.disabled = true;
        submitButton.textContent = 'Preview Only';
        return;
    }

    if (form.status !== 'published') {
        formStatus.textContent = 'This form has not been published.';
        submitButton.disabled = true;
        submitButton.textContent = 'Not Published';
        return;
    }

    if (form.paymentType === 'paid') {
        formStatus.textContent =
            `Registration fee: ${form.currency || ''} ${Number(form.price).toLocaleString()}.`;
        submitButton.textContent = 'Continue to Payment';
    } else {
        submitButton.textContent = 'Submit Registration';
        formStatus.textContent = 'Free registration';
    }

    submitButton.disabled = false;
}

async function loadForm() {
    if (!formId) {
        loadingMessage.textContent = 'No form ID was provided.';
        return;
    }

    try {
        const endpoint = isPreview
            ? `${API_URL}/${encodeURIComponent(formId)}`
            : `${API_URL}/public/${encodeURIComponent(formId)}`;

        const response = await fetch(endpoint);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'Unable to load this form.');
        }

        renderForm(result.form);

        // Display Stripe return status.
        const paymentStatus = params.get('payment');

        if (paymentStatus === 'success') {
            showMessage(
                'Payment completed. Your registration will be confirmed after payment verification.'
            );
        } else if (paymentStatus === 'cancelled') {
            showMessage('Payment was cancelled. You can try again.', true);
        }

    } catch (error) {
        loadingMessage.textContent = error.message;
        console.error('Public form error:', error);
    }
}

formElement.addEventListener('submit', async event => {
    event.preventDefault();

    if (!currentForm || isPreview) return;

    if (currentForm.status !== 'published') {
        showMessage('This form is not published.', true);
        return;
    }

    const answers = [];

    for (const field of currentForm.fields) {
        const input = formElement.querySelector(
            `[data-field-id="${CSS.escape(field._id)}"]`
        );

        if (!input) continue;

        const value = field.type === 'checkbox'
            ? input.checked
            : input.value.trim();

        if (field.required && (value === '' || value === false)) {
            showMessage(`${field.label} is required.`, true);
            input.focus();
            return;
        }

        answers.push({
            fieldId: field._id,
            value
        });
    }

    submitButton.disabled = true;
    submitButton.textContent = currentForm.paymentType === 'paid'
        ? 'Preparing Payment...'
        : 'Submitting...';

    showMessage('');

    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(formId)}/submissions`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ answers })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || 'Unable to submit registration.'
            );
        }

        // Paid registration: redirect to Stripe Checkout.
        if (currentForm.paymentType === 'paid') {
            if (!result.checkoutUrl) {
                throw new Error('Stripe did not return a checkout URL.');
            }

            window.location.href = result.checkoutUrl;
            return;
        }

        // Free registration.
        showMessage('Registration submitted successfully. Thank you!');
        formElement.reset();
        submitButton.textContent = 'Submitted';

    } catch (error) {
        showMessage(error.message, true);
        submitButton.disabled = false;
        submitButton.textContent =
            currentForm.paymentType === 'paid'
                ? 'Continue to Payment'
                : 'Submit Registration';
    }
});

loadForm();
