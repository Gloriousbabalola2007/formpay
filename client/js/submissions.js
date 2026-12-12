const API_URL = 'https://formpay-api.onrender.com/api/forms';

const formTitle = document.getElementById('formTitle');
const submissionCount = document.getElementById('submissionCount');
const submissionsContainer = document.getElementById('submissionsContainer');
const submissionsTable = document.getElementById('submissionsTable');
const message = document.getElementById('message');

const searchInput = document.getElementById('searchInput');
const dateFilter = document.getElementById('dateFilter');
const exportBtn = document.getElementById('exportBtn');

const params = new URLSearchParams(window.location.search);
const formId = params.get('id');

let allSubmissions = [];
let formFields = [];

function createCell(value) {
    const cell = document.createElement('td');
    cell.textContent = value;
    return cell;
}

function displayAnswers(submission) {
    const detailsRow = document.createElement('tr');
    const detailsCell = document.createElement('td');

    detailsCell.colSpan = 5;
    detailsCell.className = 'details';

    (submission.answers || []).forEach(answer => {
        const item = document.createElement('div');
        item.className = 'answer';

        const label = document.createElement('strong');
        label.textContent = answer.label;

        const value = document.createElement('span');
        value.textContent = typeof answer.value === 'boolean'
            ? (answer.value ? 'Yes' : 'No')
            : String(answer.value ?? '');

        item.append(label, value);
        detailsCell.appendChild(item);
    });

    detailsRow.appendChild(detailsCell);

    return {
        row: detailsRow,
        content: detailsCell
    };
}

function getAnswer(submission, keyword) {
    const answer = (submission.answers || []).find(item =>
        String(item.label || '').toLowerCase().includes(keyword)
    );

    return String(answer?.value ?? 'Not provided');
}

function getFilteredSubmissions() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const filter = dateFilter.value;

    const now = new Date();
    const today = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    return allSubmissions.filter(submission => {
        const name = getAnswer(submission, 'name').toLowerCase();
        const email = getAnswer(submission, 'email').toLowerCase();

        const matchesSearch =
            name.includes(searchTerm) ||
            email.includes(searchTerm);

        const submittedDate = new Date(submission.createdAt);

        let matchesDate = true;

        if (filter === 'today') {
            matchesDate = submittedDate >= today && submittedDate <= now;
        } else if (filter === '7' || filter === '30') {
            const days = Number(filter);
            const cutoff = new Date(
                now.getTime() - days * 24 * 60 * 60 * 1000
            );

            matchesDate = submittedDate >= cutoff && submittedDate <= now;
        }

        return matchesSearch && matchesDate;
    });
}

function renderSubmissions() {
    const filteredSubmissions = getFilteredSubmissions();

    submissionsContainer.replaceChildren();

    if (filteredSubmissions.length === 0) {
        submissionsTable.hidden = true;
        message.hidden = false;

        message.textContent = allSubmissions.length === 0
            ? 'No registrations have been received yet.'
            : 'No registrations match your search or date filter.';

        return;
    }

    filteredSubmissions.forEach(submission => {
        const name = getAnswer(submission, 'name');
        const email = getAnswer(submission, 'email');

        const date = new Date(submission.createdAt);

        const row = document.createElement('tr');

        row.append(
            createCell(name),
            createCell(email),
            createCell(date.toLocaleString())
        );

        const statusCell = document.createElement('td');
        const status = document.createElement('span');

        status.className = 'status';
        status.textContent = 'Submitted';

        statusCell.appendChild(status);
        row.appendChild(statusCell);

        const actionCell = document.createElement('td');
        const viewButton = document.createElement('button');

        viewButton.className = 'view-btn';
        viewButton.textContent = 'View Answers';

        const details = displayAnswers(submission);

        viewButton.addEventListener('click', () => {
            details.content.classList.toggle('open');

            viewButton.textContent = details.content.classList.contains('open')
                ? 'Hide Answers'
                : 'View Answers';
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        submissionsContainer.appendChild(row);
        submissionsContainer.appendChild(details.row);
    });

    submissionsTable.hidden = false;
    message.hidden = true;
}

function escapeCSV(value) {
    let text = String(value ?? '');

    // Prevent spreadsheet formula execution.
    if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {
    const submissions = getFilteredSubmissions();

    if (submissions.length === 0) {
        alert('There are no registrations to export.');
        return;
    }

    const answerLabels = [
        ...new Set(
            submissions.flatMap(submission =>
                (submission.answers || []).map(answer => answer.label)
            )
        )
    ];

    const headers = [
        'Registrant',
        'Email',
        'Date Submitted',
        'Status',
        ...answerLabels
    ];

    const rows = submissions.map(submission => {
        const answers = submission.answers || [];

        const answerValues = answerLabels.map(label => {
            const answer = answers.find(item => item.label === label);
            return answer?.value ?? '';
        });

        return [
            getAnswer(submission, 'name'),
            getAnswer(submission, 'email'),
            new Date(submission.createdAt).toLocaleString(),
            'Submitted',
            ...answerValues
        ];
    });

    const csvContent = [
        headers.map(escapeCSV).join(','),
        ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');

    const blob = new Blob(
        ['\uFEFF' + csvContent],
        { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'formpay-registrations.csv';

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

async function loadSubmissions() {
    if (!formId) {
        message.textContent = 'No form ID was provided.';
        formTitle.textContent = 'Form not found';
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(formId)}/submissions`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'Unable to load registrations.');
        }

        formTitle.textContent = result.form.title;

        allSubmissions = result.submissions || [];
        submissionCount.textContent = allSubmissions.length;

        renderSubmissions();

    } catch (error) {
        console.error('Submissions error:', error);
        message.hidden = false;
        message.textContent = error.message;
    }
}

searchInput.addEventListener('input', renderSubmissions);
dateFilter.addEventListener('change', renderSubmissions);
exportBtn.addEventListener('click', exportCSV);

loadSubmissions();