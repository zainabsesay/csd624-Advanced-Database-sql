
let feeSearchTimer = null;

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('feeStudentSearch');

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            clearTimeout(feeSearchTimer);
            feeSearchTimer = setTimeout(searchFeeStudent, 400);
        });
    }
});

/**
 * Search for students and their fee balances.
 */
async function searchFeeStudent() {
    const searchInput = document.getElementById('feeStudentSearch');
    const container = document.getElementById('feeStudentResult');

    if (!searchInput || !container) return;

    const q = searchInput.value.trim();

    if (q.length < 2) {
        container.innerHTML = `
            <p style="text-align:center;padding:32px;color:#607D9B;">
                Enter at least two characters to search for a student.
            </p>
        `;
        return;
    }

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            Searching student fee balances...
        </p>
    `;

    try {
        const data = await api.get(
            `/fees/student-balance?search=${encodeURIComponent(q)}`
        );

        if (!Array.isArray(data)) {
            throw new Error('The fee balance API did not return a list.');
        }

        renderFeeBalance(data);
    } catch (error) {
        console.error('Failed to load student fee balances:', error);

        container.innerHTML = `
            <p style="text-align:center;padding:32px;color:#c62828;">
                Unable to load fee balances. Please check the backend API
                and try again.
            </p>
        `;
    }
}

/**
 * Display each student's fees and outstanding balance.
 */
function renderFeeBalance(data) {
    const container = document.getElementById('feeStudentResult');

    if (!container) return;

    if (!data.length) {
        container.innerHTML = `
            <p style="text-align:center;padding:32px;color:#607D9B;">
                No students found.
            </p>
        `;
        return;
    }

    container.innerHTML = data.map(student => {
        const fees = Array.isArray(student.fees) ? student.fees : [];
        const balanceOwing = Number(student.BalanceOwing) || 0;

        return `
            <div class="card" style="margin-bottom:12px;">
                <div class="card__header">
                    <div>
                        <span style="font-weight:700;font-size:1rem;">
                            ${escapeFeeText(student.StudentName || '')}
                        </span>

                        <code style="font-size:.8rem;color:#607D9B;margin-left:8px;">
                            ${escapeFeeText(student.StudentNumber || '')}
                        </code>

                        <span class="badge badge--info" style="margin-left:8px;">
                            ${escapeFeeText(student.ProgrammeLevel ?? '')}
                        </span>
                    </div>

                    <span class="badge badge--${balanceOwing > 0 ? 'danger' : 'success'}">
                        ${
                            balanceOwing > 0
                                ? `${formatGBP(balanceOwing)} outstanding`
                                : 'Fully paid'
                        }
                    </span>
                </div>

                ${
                    fees.length
                        ? `
                            <div style="overflow-x:auto;">
                                <table class="data-table" style="margin-top:12px;">
                                    <thead>
                                        <tr>
                                            <th>Fee Type</th>
                                            <th>Amount Due</th>
                                            <th>Paid</th>
                                            <th>Balance</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        ${fees.map(fee => {
                                            const due = Number(fee.FeeDue) || 0;
                                            const paid = Number(fee.AmountPaid) || 0;
                                            const balance = Number(fee.Balance) || 0;

                                            return `
                                                <tr>
                                                    <td>${escapeFeeText(fee.FeeType || '')}</td>

                                                    <td>${formatGBP(due)}</td>

                                                    <td style="color:var(--color-green);font-weight:600;">
                                                        ${formatGBP(paid)}
                                                    </td>

                                                    <td style="color:${balance > 0 ? 'var(--color-red)' : 'var(--color-green)'};font-weight:700;">
                                                        ${formatGBP(balance)}
                                                    </td>

                                                    <td>
                                                        ${
                                                            balance > 0
                                                                ? `
                                                                    <button
                                                                        type="button"
                                                                        class="btn btn--primary btn--sm"
                                                                        onclick="recordPayment(
                                                                            ${Number(student.StudentID)},
                                                                            ${Number(fee.FeeID)},
                                                                            ${balance}
                                                                        )">
                                                                        Pay ${formatGBP(balance)}
                                                                    </button>
                                                                `
                                                                : `
                                                                    <span class="badge badge--success">
                                                                        Cleared
                                                                    </span>
                                                                `
                                                        }
                                                    </td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        `
                        : `
                            <p style="text-align:center;padding:20px;color:#607D9B;">
                                No fee records found for this student.
                            </p>
                        `
                }
            </div>
        `;
    }).join('');
}

/**
 * Record a full or partial payment.
 */
async function recordPayment(studentId, feeId, balanceOwing) {
    const amountInput = prompt(
        `Enter the payment amount in GBP.\nOutstanding balance: ${formatGBP(balanceOwing)}`
    );

    if (amountInput === null || amountInput.trim() === '') {
        return;
    }

    const amount = Number(amountInput);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert('Please enter a valid payment amount greater than zero.');
        return;
    }

    if (amount > balanceOwing + 0.000001) {
        alert(
            `The payment cannot exceed the outstanding balance of ${formatGBP(balanceOwing)}.`
        );
        return;
    }

    const methodChoice = prompt(
        'Select payment method:\n' +
        '1 = Bank Transfer\n' +
        '2 = Card\n' +
        '3 = Bursary\n' +
        '4 = Cash'
    );

    if (methodChoice === null) return;

    const methods = {
        '1': 'BankTransfer',
        '2': 'Card',
        '3': 'Bursary',
        '4': 'Cash'
    };

    const paymentMethod = methods[methodChoice.trim()];

    if (!paymentMethod) {
        alert('Invalid payment method. Please select 1, 2, 3, or 4.');
        return;
    }

    try {
        await api.post('/fees/payments', {
            studentId,
            feeId,
            amountPaid: amount,
            paymentMethod
        });

        if (typeof showToast === 'function') {
            showToast(
                `Payment of ${formatGBP(amount)} recorded successfully.`,
                'success'
            );
        } else {
            alert(`Payment of ${formatGBP(amount)} recorded successfully.`);
        }

        // Refresh the current search results.
        await searchFeeStudent();
    } catch (error) {
        console.error('Failed to record payment:', error);

        if (typeof showToast === 'function') {
            showToast(
                error.message || 'Failed to record payment.',
                'error'
            );
        } else {
            alert('Failed to record payment. Please try again.');
        }
    }
}

/**
 * Format monetary values in British pounds.
 */
function formatGBP(amount) {
    return '£' + (Number(amount) || 0).toLocaleString('en-GB', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/**
 * Escape values before inserting them into HTML.
 */
function escapeFeeText(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

// Expose functions for HTML event handlers.
window.searchFeeStudent = searchFeeStudent;
window.renderFeeBalance = renderFeeBalance;
window.recordPayment = recordPayment;
