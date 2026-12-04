
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('bookSearch');
    const categorySelect = document.getElementById('bookCategory');

    if (searchInput) {
        searchInput.addEventListener('input', debounce(searchBooks, 400));
    }

    if (categorySelect) {
        categorySelect.addEventListener('change', searchBooks);
    }

    searchBooks();
});

/**
 * Delay search requests while the user is typing.
 */
function debounce(callback, delay) {
    let timer;

    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => callback.apply(this, args), delay);
    };
}

/**
 * Search and display library books.
 */
async function searchBooks() {
    const searchInput = document.getElementById('bookSearch');
    const categorySelect = document.getElementById('bookCategory');
    const container = document.getElementById('booksTable');

    if (!container) return;

    const query = searchInput ? searchInput.value.trim() : '';
    const category = categorySelect ? categorySelect.value : '';

    const params = new URLSearchParams();

    if (query) params.set('search', query);
    if (category) params.set('category', category);

    const queryString = params.toString();
    const endpoint = '/library/books' +
        (queryString ? `?${queryString}` : '');

    container.innerHTML = `
        <p style="text-align:center;padding:24px;color:#607D9B;">
            Loading library catalogue...
        </p>
    `;

    try {
        const books = await api.get(endpoint);

        if (!Array.isArray(books)) {
            throw new Error('The books API did not return a list.');
        }

        renderBooks(books);
    } catch (error) {
        console.error('Error loading library books:', error);

        container.innerHTML = `
            <p style="text-align:center;padding:24px;color:#c62828;">
                Unable to load books. Please check the Library API
                and ensure the backend server is running.
            </p>
        `;
    }
}

/**
 * Render the book catalogue.
 */
function renderBooks(books) {
    const container = document.getElementById('booksTable');

    if (!container) return;

    if (books.length === 0) {
        container.innerHTML = `
            <div class="card">
                <p style="text-align:center;padding:24px;color:#607D9B;">
                    No books found matching your search.
                </p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="card">
            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>ISBN</th>
                            <th>Title</th>
                            <th>Author</th>
                            <th>Available</th>
                            <th>Location</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${books.map(book => {
                            const available = Number(book.AvailableCopies) || 0;
                            const total = Number(book.TotalCopies) || 0;

                            return `
                                <tr>
                                    <td>
                                        <code style="font-size:.8rem;">
                                            ${escapeLibraryText(book.ISBN || '')}
                                        </code>
                                    </td>

                                    <td>
                                        <div style="font-weight:600;">
                                            ${escapeLibraryText(book.Title || '')}
                                        </div>

                                        <div style="font-size:.8rem;color:#607D9B;">
                                            ${escapeLibraryText(book.Publisher || '')}
                                            ${escapeLibraryText(book.PublishedYear || '')}
                                        </div>
                                    </td>

                                    <td>
                                        ${escapeLibraryText(book.Author || '')}
                                    </td>

                                    <td>
                                        <span class="badge badge--${available > 0 ? 'success' : 'danger'}">
                                            ${available} / ${total}
                                        </span>
                                    </td>

                                    <td>
                                        <code>
                                            ${escapeLibraryText(book.Location || '—')}
                                        </code>
                                    </td>

                                    <td>
                                        ${
                                            available > 0
                                                ? `<button
                                                        type="button"
                                                        class="btn btn--primary btn--sm"
                                                        onclick="issueLoan(${Number(book.BookID)}, '${escapeJavaScriptString(book.Title || '')}')">
                                                        Issue Loan
                                                   </button>`
                                                : `<button
                                                        type="button"
                                                        class="btn btn--ghost btn--sm"
                                                        disabled>
                                                        Unavailable
                                                   </button>`
                                        }
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/**
 * Issue a book to a student.
 */
async function issueLoan(bookId, bookTitle) {
    const studentNumber = prompt(
        `Issue "${bookTitle}" to a student.\nEnter Student Number:`
    );

    if (!studentNumber || !studentNumber.trim()) {
        return;
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const formattedDueDate = [
        dueDate.getFullYear(),
        String(dueDate.getMonth() + 1).padStart(2, '0'),
        String(dueDate.getDate()).padStart(2, '0')
    ].join('-');

    try {
        await api.post('/library/loans', {
            bookId,
            studentNumber: studentNumber.trim(),
            dueDate: formattedDueDate
        });

        showLibraryMessage(
            `Book issued successfully to ${studentNumber.trim()}.`,
            'success'
        );

        await searchBooks();
    } catch (error) {
        console.error('Error issuing book:', error);

        showLibraryMessage(
            error.message || 'Unable to issue the book. Please try again.',
            'error'
        );
    }
}

/**
 * Load overdue loans.
 */
async function loadOverdueLoans() {
    const container = document.getElementById('booksTable');

    if (!container) return;

    container.innerHTML = `
        <p style="text-align:center;padding:24px;color:#607D9B;">
            Loading overdue loans...
        </p>
    `;

    try {
        const loans = await api.get('/library/overdue');

        if (!Array.isArray(loans)) {
            throw new Error('The overdue-loans API did not return a list.');
        }

        renderOverdueLoans(loans);
    } catch (error) {
        console.error('Error loading overdue loans:', error);

        container.innerHTML = `
            <div class="card">
                <p style="text-align:center;padding:24px;color:#c62828;">
                    Unable to load overdue loans. Please check the
                    Library API and try again.
                </p>

                <div style="text-align:center;padding-bottom:16px;">
                    <button class="btn btn--ghost" onclick="searchBooks()">
                        Back to Books
                    </button>
                </div>
            </div>
        `;
    }
}

/**
 * Render overdue loans.
 */
function renderOverdueLoans(loans) {
    const container = document.getElementById('booksTable');

    if (!container) return;

    if (loans.length === 0) {
        container.innerHTML = `
            <div class="card">
                <div class="card__header">
                    <span class="card__title">Overdue Loans</span>
                </div>

                <p style="text-align:center;padding:24px;color:#607D9B;">
                    There are no overdue loans.
                </p>

                <div style="text-align:center;padding-bottom:16px;">
                    <button class="btn btn--ghost" onclick="searchBooks()">
                        Back to Books
                    </button>
                </div>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="card">
            <div class="card__header">
                <span class="card__title" style="color:var(--color-red);">
                    Overdue Loans
                </span>

                <button class="btn btn--ghost btn--sm"
                    onclick="searchBooks()">
                    Back to Books
                </button>
            </div>

            <div style="overflow-x:auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Student</th>
                            <th>Book</th>
                            <th>Due Date</th>
                            <th>Days Overdue</th>
                            <th>Fine (£)</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${loans.map(loan => `
                            <tr>
                                <td>
                                    ${escapeLibraryText(loan.StudentName || '')}
                                    <br>
                                    <code style="font-size:.75rem;">
                                        ${escapeLibraryText(loan.StudentNumber || '')}
                                    </code>
                                </td>

                                <td>
                                    ${escapeLibraryText(loan.Title || '')}
                                </td>

                                <td>
                                    ${formatLibraryDate(loan.DueDate)}
                                </td>

                                <td>
                                    <span class="badge badge--danger">
                                        ${Number(loan.DaysOverdue) || 0} days
                                    </span>
                                </td>

                                <td style="font-weight:700;color:var(--color-red);">
                                    £${(Number(loan.FineGBP) || 0).toFixed(2)}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        class="btn btn--ghost btn--sm"
                                        onclick="processReturn(${Number(loan.LoanID)})">
                                        Return
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/**
 * Process a book return.
 */
async function processReturn(loanId) {
    if (!confirm('Confirm that this book has been returned?')) {
        return;
    }

    try {
        await api.patch(`/library/loans/${loanId}/return`);

        showLibraryMessage('Book returned successfully.', 'success');

        await loadOverdueLoans();
    } catch (error) {
        console.error('Error processing book return:', error);

        showLibraryMessage(
            error.message || 'Unable to process the book return.',
            'error'
        );
    }
}

/**
 * Escape values before inserting them into HTML.
 */
function escapeLibraryText(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

/**
 * Escape a title used inside a JavaScript string in an HTML attribute.
 */
function escapeJavaScriptString(value) {
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '\\"')
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n')
        .replace(/</g, '\\x3C')
        .replace(/>/g, '\\x3E');
}

/**
 * Format a date for display.
 */
function formatLibraryDate(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return escapeLibraryText(value);
    }

    return date.toLocaleDateString('en-GB');
}

/**
 * Display a toast if the application provides one.
 */
function showLibraryMessage(message, type) {
    if (typeof showToast === 'function') {
        showToast(message, type);
    } else {
        alert(message);
    }
}

// Expose functions used by HTML buttons.
window.searchBooks = searchBooks;
window.issueLoan = issueLoan;
window.loadOverdueLoans = loadOverdueLoans;
window.processReturn = processReturn;
window.renderBooks = renderBooks;
window.renderOverdueLoans = renderOverdueLoans;
