
const API_BASE_URL = 'https://formpay-api.onrender.com/api';
const API_URL = `${API_BASE_URL}/forms`;

const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
const closeSidebar = document.getElementById('closeSidebar');

const formsContainer = document.getElementById('formsContainer');
const totalForms = document.getElementById('totalForms');
const totalSubmissions = document.getElementById('totalSubmissions');
const successfulPayments = document.getElementById('successfulPayments');
const grossSales = document.getElementById('grossSales');
const activityContainer = document.getElementById('activityContainer');

if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}

if (closeSidebar && sidebar) {
    closeSidebar.addEventListener('click', () => {
        sidebar.classList.remove('open');
    });
}

function createCell(value) {
    const cell = document.createElement('td');
    cell.textContent = value ?? '';
    return cell;
}

function createActionButton(label, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.className = className;
    button.addEventListener('click', onClick);
    return button;
}

function getPublicFormUrl(formId) {
    return new URL(
        `public-form.html?id=${encodeURIComponent(formId)}`,
        window.location.href
    ).href;
}

async function copyFormLink(formId) {
    const url = getPublicFormUrl(formId);

    try {
        await navigator.clipboard.writeText(url);
        alert('Public form link copied successfully!');
    } catch (error) {
        window.prompt('Copy your public form link:', url);
    }
}

async function publishForm(formId, button) {
    if (!confirm('Are you sure you want to publish this form?')) return;

    button.disabled = true;
    button.textContent = 'Publishing...';

    try {
        const response = await fetch(`${API_URL}/${formId}/publish`, {
            method: 'PATCH',
            credentials: 'include'
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'Unable to publish form.');
        }

        alert('Form published successfully!');
        await loadForms();
        await loadDashboardStats();
    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = 'Publish';
    }
}

async function deleteForm(formId, button) {
    const confirmed = confirm(
        'Are you sure you want to delete this form? This action cannot be undone.'
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = 'Deleting...';

    try {
        const response = await fetch(`${API_URL}/${formId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'Unable to delete form.');
        }

        alert('Form deleted successfully.');
        await loadForms();
        await loadDashboardStats();
    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = 'Delete';
    }
}

function addFormActions(row, form) {
    const actionsCell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'form-actions';

    const previewButton = createActionButton(
        'Preview',
        'table-action preview-action',
        () => {
            const previewUrl = getPublicFormUrl(form._id) + '&preview=1';
            window.open(previewUrl, '_blank', 'noopener');
        }
    );

    actions.appendChild(previewButton);

    if (form.status === 'draft') {
        const publishButton = createActionButton(
            'Publish',
            'table-action publish-action',
            () => publishForm(form._id, publishButton)
        );

        actions.appendChild(publishButton);
    } else {
        const copyButton = createActionButton(
            'Copy link',
            'table-action copy-action',
            () => copyFormLink(form._id)
        );

        actions.appendChild(copyButton);
    }

    const deleteButton = createActionButton(
        'Delete',
        'table-action delete-action',
        () => deleteForm(form._id, deleteButton)
    );

    actions.appendChild(deleteButton);
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
}

async function loadForms() {
    if (!formsContainer) return;

    formsContainer.innerHTML =
        '<tr><td colspan="6">Loading your forms...</td></tr>';

    try {
        const response = await fetch(API_URL, {
            credentials: 'include'
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'Unable to retrieve forms.');
        }

        const forms = result.forms || [];

        if (totalForms) {
            totalForms.textContent = forms.length;
        }

        formsContainer.replaceChildren();

        if (forms.length === 0) {
            formsContainer.innerHTML =
                '<tr><td colspan="6">You have not created any forms yet.</td></tr>';
            return;
        }

        forms.forEach(form => {
            const row = document.createElement('tr');

            row.appendChild(createCell(form.title));
            row.appendChild(createCell(form.category));

            row.appendChild(createCell(
                form.paymentType === 'paid'
                    ? `${form.currency || ''} ${Number(form.price).toLocaleString()}`
                    : 'Free'
            ));

            const statusCell = document.createElement('td');
            const status = document.createElement('span');

            status.className = 'status ' +
                (form.status === 'published'
                    ? 'active-status'
                    : 'draft-status');

            status.textContent = form.status || 'draft';
            statusCell.appendChild(status);
            row.appendChild(statusCell);

            row.appendChild(createCell(
                form.createdAt
                    ? new Date(form.createdAt).toLocaleDateString()
                    : '—'
            ));

            addFormActions(row, form);
            formsContainer.appendChild(row);
        });
    } catch (error) {
        if (error.message.toLowerCase().includes('log in') ||
            error.message.toLowerCase().includes('session')) {
            window.location.href = 'login.html';
            return;
        }

        formsContainer.innerHTML =
            '<tr><td colspan="6">Unable to load forms. Please refresh.</td></tr>';

        console.error('Dashboard forms error:', error);
    }
}

function renderActivity(recentForms, recentSubmissions) {
    if (!activityContainer) return;

    activityContainer.replaceChildren();

    const activities = [];

    (recentForms || []).forEach(form => {
        activities.push({
            type: 'form',
            message: 'Form created',
            title: form.title,
            date: form.createdAt
        });
    });

    (recentSubmissions || []).forEach(submission => {
        activities.push({
            type: 'registration',
            message: 'New registration received',
            title: submission.form?.title || 'Form submission',
            date: submission.createdAt
        });
    });

    activities.sort((a, b) =>
        new Date(b.date || 0) - new Date(a.date || 0)
    );

    if (activities.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'activity-item';

        const content = document.createElement('div');
        const title = document.createElement('strong');
        const description = document.createElement('p');

        title.textContent = 'No recent activity';
        description.textContent =
            'Create a form or receive a registration to see activity here.';

        content.append(title, description);
        empty.appendChild(content);
        activityContainer.appendChild(empty);
        return;
    }

    activities.slice(0, 6).forEach(activity => {
        const item = document.createElement('div');
        item.className = 'activity-item';

        const icon = document.createElement('span');
        icon.className = 'activity-icon';
        icon.textContent = activity.type === 'registration' ? '✓' : '+';

        const content = document.createElement('div');

        const title = document.createElement('strong');
        title.textContent = activity.message;

        const description = document.createElement('p');
        description.textContent = activity.title || '';

        const date = document.createElement('small');
        date.textContent = activity.date
            ? new Date(activity.date).toLocaleString()
            : '';

        content.append(title, description, date);
        item.append(icon, content);
        activityContainer.appendChild(item);
    });
}

async function loadDashboardStats() {
    try {
        const response = await fetch(`${API_URL}/stats/overview`, {
            credentials: 'include'
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || 'Unable to retrieve dashboard statistics.'
            );
        }

        const stats = result.stats || {};

        if (totalForms) totalForms.textContent = stats.totalForms ?? 0;
        if (totalSubmissions) {
            totalSubmissions.textContent = stats.totalSubmissions ?? 0;
        }

        if (successfulPayments) {
            successfulPayments.textContent = stats.successfulPayments ?? 0;
        }

        if (grossSales) {
            grossSales.textContent = '₦' +
                Number(stats.grossSales || 0).toLocaleString();
        }

        renderActivity(result.recentForms, result.recentSubmissions);
    } catch (error) {
        console.error('Dashboard statistics error:', error);

        if (activityContainer) {
            activityContainer.textContent =
                'Unable to load recent activity.';
        }
    }
}

async function checkDashboardAuthentication() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!response.ok) {
            window.location.href = 'login.html';
            return false;
        }

        const result = await response.json();

        if (!result.success || !result.user) {
            window.location.href = 'login.html';
            return false;
        }

        const userName = document.getElementById('userName');

        if (userName) {
            userName.textContent = result.user.fullName || 'Organiser';
        }

        const userDetails = document.querySelector('.user-details strong');

        if (userDetails) {
            userDetails.textContent = result.user.fullName || 'Organiser';
        }

        return true;
    } catch (error) {
        console.error('Dashboard authentication error:', error);
        window.location.href = 'login.html';
        return false;
    }
}

async function initialiseDashboard() {
    const authenticated = await checkDashboardAuthentication();

    if (!authenticated) return;

    // Only load dashboard data on the dashboard page.
    if (formsContainer) {
        await Promise.all([
            loadForms(),
            loadDashboardStats()
        ]);
    }
}

initialiseDashboard();
