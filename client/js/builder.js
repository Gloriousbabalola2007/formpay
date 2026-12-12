const API_BASE_URL = 'https://formpay-api.onrender.com/api';
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('creatform');

    if (!form) {
        console.error('FormPay: #creatform was not found.');
        return;
    }

    const paymentType = document.getElementById('paymentType');
    const paymentOptions = document.getElementById('paymentOptions');
    const priceInput = document.getElementById('price');
    const currencyInput = document.getElementById('currency');
    const providerInput = document.getElementById('paymentProvider');

    const fieldsList = document.getElementById('customFieldsList');
    const fieldType = document.getElementById('fieldType');
    const addFieldButton = document.getElementById('addFieldButton');
    const message = document.getElementById('builderMessage');

    const titleInput = document.getElementById('formTitle');
    const descriptionInput = document.getElementById('formDescription');

    const previewTitle = document.getElementById('previewTitle');
    const previewDescription = document.getElementById('previewDescription');
    const previewPayment = document.getElementById('previewPayment');
    const previewFields = document.getElementById('previewFields');

    let customFields = [];

    function showMessage(text, isError = false) {
        if (!message) return;
        message.textContent = text;
        message.style.color = isError ? '#dc2626' : '#16a34a';
    }

    // Show payment settings only for paid forms.
    function updatePaymentFields() {
        const isPaid = paymentType?.value === 'paid';

        if (paymentOptions) {
            paymentOptions.hidden = !isPaid;
        }

        if (priceInput) {
            priceInput.disabled = !isPaid;
            priceInput.required = isPaid;
            if (!isPaid) priceInput.value = '';
        }

        if (currencyInput) {
            currencyInput.disabled = !isPaid;
        }

        if (providerInput) {
            providerInput.disabled = !isPaid;
            providerInput.required = isPaid;
            if (!isPaid) providerInput.value = '';
        }

        updatePreview();
    }

    // Update the preview.
    function updatePreview() {
        if (previewTitle) {
            previewTitle.textContent = titleInput?.value.trim() || 'Your form title';
        }

        if (previewDescription) {
            previewDescription.textContent =
                descriptionInput?.value.trim() ||
                'Your form description will appear here.';
        }

        if (previewPayment) {
            if (paymentType?.value === 'paid') {
                previewPayment.textContent =
                    `Paid registration: ${currencyInput?.value || 'NGN'} ${priceInput?.value || '0'}`;
            } else {
                previewPayment.textContent = 'Free registration';
            }
        }

        if (previewFields) {
            previewFields.replaceChildren();

            if (customFields.length === 0) {
                const empty = document.createElement('p');
                empty.className = 'preview-empty';
                empty.textContent = 'Your custom fields will appear here.';
                previewFields.appendChild(empty);
                return;
            }

            customFields.forEach(field => {
                const item = document.createElement('p');
                item.textContent =
                    `${field.label || 'Untitled field'} (${field.type})` +
                    (field.required ? ' *' : '');
                previewFields.appendChild(item);
            });
        }
    }

    // Draw the custom fields.
    function renderFields() {
        if (!fieldsList) {
            console.error('FormPay: #customFieldsList was not found.');
            return;
        }

        fieldsList.replaceChildren();

        if (customFields.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-fields-message';
            empty.innerHTML =
                '<p>No custom fields added yet.</p><small>Start by adding fields below.</small>';
            fieldsList.appendChild(empty);
            updatePreview();
            return;
        }

        customFields.forEach((field, index) => {
            const card = document.createElement('div');
            card.className = 'custom-field-card';

            const heading = document.createElement('div');
            heading.className = 'field-card-top';

            const headingText = document.createElement('strong');
            headingText.textContent = `Field ${index + 1}`;

            const removeButton = document.createElement('button');
            removeButton.type = 'button';
            removeButton.className = 'remove-field';
            removeButton.textContent = 'Remove';
            removeButton.dataset.index = index;

            heading.append(headingText, removeButton);

            const labelWrapper = document.createElement('div');
            labelWrapper.className = 'builder-field';

            const label = document.createElement('label');
            label.textContent = 'Field label';

            const labelInput = document.createElement('input');
            labelInput.type = 'text';
            labelInput.className = 'custom-field-label';
            labelInput.dataset.index = index;
            labelInput.placeholder = 'e.g. Full name';
            labelInput.value = field.label;
            labelInput.required = true;

            labelWrapper.append(label, labelInput);
            card.append(heading, labelWrapper);

            if (field.type === 'select') {
                const optionsWrapper = document.createElement('div');
                optionsWrapper.className = 'builder-field';

                const optionsLabel = document.createElement('label');
                optionsLabel.textContent = 'Dropdown options';

                const optionsInput = document.createElement('input');
                optionsInput.type = 'text';
                optionsInput.className = 'custom-field-options';
                optionsInput.dataset.index = index;
                optionsInput.placeholder = 'Option 1, Option 2, Option 3';
                optionsInput.value = field.options;

                optionsWrapper.append(optionsLabel, optionsInput);
                card.appendChild(optionsWrapper);
            }

            const requiredLabel = document.createElement('label');
            requiredLabel.className = 'field-required';

            const requiredInput = document.createElement('input');
            requiredInput.type = 'checkbox';
            requiredInput.className = 'custom-field-required';
            requiredInput.dataset.index = index;
            requiredInput.checked = field.required;

            requiredLabel.append(
                requiredInput,
                document.createTextNode(' Required field')
            );

            card.appendChild(requiredLabel);
            fieldsList.appendChild(card);
        });

        updatePreview();
    }

    // Add a field.
    if (addFieldButton) {
        addFieldButton.addEventListener('click', () => {
            const selectedType = fieldType?.value;

            if (!selectedType) {
                showMessage('Select a field type before clicking Add Field.', true);
                return;
            }

            customFields.push({
                label: '',
                type: selectedType,
                required: false,
                options: ''
            });

            fieldType.value = '';
            showMessage('');
            renderFields();
        });
    }

    // Update field labels and dropdown options.
    if (fieldsList) {
        fieldsList.addEventListener('input', event => {
            const index = Number(event.target.dataset.index);
            if (!Number.isInteger(index) || !customFields[index]) return;

            if (event.target.classList.contains('custom-field-label')) {
                customFields[index].label = event.target.value;
            }

            if (event.target.classList.contains('custom-field-options')) {
                customFields[index].options = event.target.value;
            }

            updatePreview();
        });

        fieldsList.addEventListener('change', event => {
            const index = Number(event.target.dataset.index);
            if (!Number.isInteger(index) || !customFields[index]) return;

            if (event.target.classList.contains('custom-field-required')) {
                customFields[index].required = event.target.checked;
            }

            updatePreview();
        });

        fieldsList.addEventListener('click', event => {
            const button = event.target.closest('.remove-field');
            if (!button) return;

            const index = Number(button.dataset.index);
            if (!Number.isInteger(index)) return;

            customFields.splice(index, 1);
            renderFields();
        });
    }

    // Update payment and preview when values change.
    paymentType?.addEventListener('change', updatePaymentFields);

    [titleInput, descriptionInput, priceInput, currencyInput].forEach(input => {
        input?.addEventListener('input', updatePreview);
        input?.addEventListener('change', updatePreview);
    });

    // Create and save the form.
    form.addEventListener('submit', async event => {
        event.preventDefault();
        showMessage('');

        const submitButton = form.querySelector('button[type="submit"]');
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Creating form...';
        }

        try {
            const title = titleInput?.value.trim();
            const description = descriptionInput?.value.trim();
            const category = document.getElementById('formCategory')?.value;
            const selectedPaymentType = paymentType?.value || 'free';

            if (!title || !description || !category) {
                throw new Error('Please complete the title, description and category.');
            }

            if (customFields.length === 0) {
                throw new Error('Please add at least one custom field.');
            }

            const fields = customFields.map(field => {
                if (!field.label.trim()) {
                    throw new Error('Please enter a label for every custom field.');
                }

                const options = field.type === 'select'
                    ? field.options.split(',').map(value => value.trim()).filter(Boolean)
                    : [];

                if (field.type === 'select' && options.length === 0) {
                    throw new Error(`Add dropdown options for "${field.label}".`);
                }

                return {
                    label: field.label.trim(),
                    type: field.type,
                    required: field.required,
                    options
                };
            });

            if (selectedPaymentType === 'paid') {
                if (!priceInput?.value || Number(priceInput.value) <= 0) {
                    throw new Error('Enter a valid registration price.');
                }

                if (!providerInput?.value) {
                    throw new Error('Select a payment provider.');
                }
            }

            const formData = {
                title,
                description,
                category,
                paymentType: selectedPaymentType,
                price: selectedPaymentType === 'paid' ? Number(priceInput.value) : 0,
                currency: selectedPaymentType === 'paid' ? currencyInput.value : 'NGN',
                paymentProvider: selectedPaymentType === 'paid' ? providerInput.value : '',
                fields
            };

            const response = await fetch(`${API_BASE_URL}/forms`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Unable to create form.');
            }

            showMessage('Form created successfully. Opening dashboard...');

            window.location.href = 'dashboard.html';

        } catch (error) {
            console.error('Form creation error:', error);
            showMessage(error.message || 'Something went wrong.', true);

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Create Form';
            }
        }
    });

    // Initial page setup.
    updatePaymentFields();
    renderFields();

    console.log('FormPay builder loaded successfully.');
});
