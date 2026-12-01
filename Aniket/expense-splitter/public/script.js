
const API = "/api";

// HTML elements
const memberForm = document.getElementById("memberForm");
const memberName = document.getElementById("memberName");
const membersList = document.getElementById("membersList");

const expenseForm = document.getElementById("expenseForm");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const paidBy = document.getElementById("paidBy");
const shareMembers = document.getElementById("shareMembers");

const expensesList = document.getElementById("expensesList");
const balancesList = document.getElementById("balancesList");
const settlementsList = document.getElementById("settlementsList");

const message = document.getElementById("message");

const memberCount = document.getElementById("memberCount");
const expenseCount = document.getElementById("expenseCount");
const totalSpending = document.getElementById("totalSpending");

// Currency formatter
function formatMoney(value) {
    return Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Show notification
function showMessage(text, type) {
    message.innerText = text;
    message.className = `message ${type}`;

    setTimeout(() => {
        message.className = "message";
        message.innerText = "";
    }, 3500);
}

// API helper
async function apiRequest(url, options = {}) {
    const response = await fetch(`${API}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// 1. GET MEMBERS
async function getMembers() {
    try {
        const members = await apiRequest("/members");
        currentMembers = members; 

        displayMembers(members);
        updateMemberDropdown(members);
        updateShareOptions(members);
        memberCount.innerText = members.length;

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Display members
function displayMembers(members) {
    membersList.innerHTML = "";

    if (members.length === 0) {
        membersList.innerHTML =
            '<p class="empty-state">No members added yet.</p>';
        return;
    }

    members.forEach(member => {
        const chip = document.createElement("div");
        chip.className = "member-chip";

        const avatar = document.createElement("span");
        avatar.className = "member-avatar";
        avatar.innerText = member.name.charAt(0).toUpperCase();

        const name = document.createElement("span");
        name.innerText = member.name;

        chip.appendChild(avatar);
        chip.appendChild(name);

        membersList.appendChild(chip);
    });
}

// Update payer dropdown
function updateMemberDropdown(members) {
    paidBy.innerHTML = '<option value="">Select payer</option>';

    members.forEach(member => {
        const option = document.createElement("option");

        option.value = member.id;
        option.innerText = member.name;

        paidBy.appendChild(option);
    });
}

// Update sharing checkboxes
function updateShareOptions(members) {
    shareMembers.innerHTML = "";

    if (members.length === 0) {
        shareMembers.innerHTML =
            '<p class="empty-state">Add members before creating an expense.</p>';
        return;
    }

    members.forEach(member => {
        const label = document.createElement("label");
        label.className = "share-option";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.name = "sharedBy";
        checkbox.value = member.id;

        const span = document.createElement("span");
        span.innerText = member.name;

        label.appendChild(checkbox);
        label.appendChild(span);

        shareMembers.appendChild(label);
    });
}

// 2. ADD MEMBER
memberForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    try {
        const data = await apiRequest("/members", {
            method: "POST",
            body: JSON.stringify({
                name: memberName.value
            })
        });

        memberName.value = "";

        showMessage(data.message, "success");

        await getMembers();

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// 3. ADD EXPENSE
expenseForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const selectedMembers = Array.from(
        document.querySelectorAll('input[name="sharedBy"]:checked')
    ).map(checkbox => Number(checkbox.value));

    try {
        const data = await apiRequest("/expenses", {
            method: "POST",
            body: JSON.stringify({
                description: description.value,
                amount: amount.value,
                paidBy: paidBy.value,
                sharedBy: selectedMembers
            })
        });

        expenseForm.reset();

        showMessage(data.message, "success");

        await refreshDashboard();

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// 4. GET AND DISPLAY EXPENSES
async function getExpenses() {
    try {
        const expenses = await apiRequest("/expenses");

        displayExpenses(expenses);

        expenseCount.innerText = expenses.length;

        const total = expenses.reduce(
            (sum, expense) => sum + Math.round(expense.amount * 100),
            0
        ) / 100;

        totalSpending.innerText = formatMoney(total);

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Display expense history
function displayExpenses(expenses) {
    expensesList.innerHTML = "";

    if (expenses.length === 0) {
        expensesList.innerHTML =
            '<p class="empty-state">No expenses added yet.</p>';
        return;
    }

    expenses.slice().reverse().forEach(expense => {
        const payer = expense.paidBy;

        const payerName = getMemberName(payer);

        const sharerNames = expense.sharedBy
            .map(id => getMemberName(id))
            .join(", ");

        const item = document.createElement("div");
        item.className = "expense-item";

        const info = document.createElement("div");
        info.className = "expense-info";

        const title = document.createElement("h3");
        title.innerText = expense.description;

        const detail = document.createElement("p");
        detail.innerText = `Paid by ${payerName} · Shared by ${sharerNames}`;

        const shareDetail = document.createElement("p");
        shareDetail.innerText = expense.shares
            .map(share =>
                `${getMemberName(share.memberId)}: ${formatMoney(share.amount)}`
            )
            .join(" | ");

        const price = document.createElement("div");
        price.className = "expense-amount";
        price.innerText = formatMoney(expense.amount);

        info.appendChild(title);
        info.appendChild(detail);
        info.appendChild(shareDetail);

        item.appendChild(info);
        item.appendChild(price);

        expensesList.appendChild(item);
    });
}

// Get member name by ID
function getMemberName(id) {
    const member = currentMembers.find(
        member => member.id === id
    );

    return member ? member.name : "Unknown";
}

// Keep current members available for rendering
let currentMembers = [];

// 5. GET BALANCES
async function getBalances() {
    try {
        const balances = await apiRequest("/balances");

        displayBalances(balances);

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Display balances
function displayBalances(balances) {
    balancesList.innerHTML = "";

    if (balances.length === 0) {
        balancesList.innerHTML =
            '<p class="empty-state">Add members to calculate balances.</p>';
        return;
    }

    balances.forEach(person => {
        const card = document.createElement("div");
        card.className = "balance-card";

        const name = document.createElement("h3");
        name.innerText = person.name;

        const label = document.createElement("p");
        const value = document.createElement("div");

        value.className = "balance-amount";

        if (person.balancePaise > 0) {
            label.innerText = "Gets back";
            value.classList.add("positive");
            value.innerText = `+${formatMoney(person.balance)}`;

        } else if (person.balancePaise < 0) {
            label.innerText = "Owes";
            value.classList.add("negative");
            value.innerText = `-${formatMoney(Math.abs(person.balance))}`;

        } else {
            label.innerText = "Settled";
            value.classList.add("neutral");
            value.innerText = formatMoney(0);
        }

        card.appendChild(name);
        card.appendChild(label);
        card.appendChild(value);

        balancesList.appendChild(card);
    });
}

// 6. GET SETTLEMENTS
async function getSettlements() {
    try {
        const settlements = await apiRequest("/settlements");

        displaySettlements(settlements);

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Display suggested payments
function displaySettlements(settlements) {
    settlementsList.innerHTML = "";

    if (settlements.length === 0) {
        const result = document.createElement("div");
        result.className = "settled-message";
        result.innerText = "Everyone is settled up! No payments needed.";

        settlementsList.appendChild(result);
        return;
    }

    settlements.forEach(payment => {
        const item = document.createElement("div");
        item.className = "settlement-item";

        const info = document.createElement("div");
        info.className = "settlement-info";

        const from = document.createElement("strong");
        from.innerText = payment.from;

        const to = document.createElement("strong");
        to.innerText = payment.to;

        info.appendChild(from);
        info.appendChild(document.createTextNode(" pays "));
        info.appendChild(to);
        info.appendChild(document.createTextNode(" to settle the debt"));

        const price = document.createElement("div");
        price.className = "settlement-amount";
        price.innerText = formatMoney(payment.amount);

        item.appendChild(info);
        item.appendChild(price);

        settlementsList.appendChild(item);
    });
}

// 7. REFRESH COMPLETE DASHBOARD
async function refreshDashboard() {
    // Fetch members first because expense rendering needs member names
    const members = await apiRequest("/members");

    currentMembers = members;

    displayMembers(members);
    updateMemberDropdown(members);
    updateShareOptions(members);
    memberCount.innerText = members.length;

    await Promise.all([
        getExpenses(),
        getBalances(),
        getSettlements()
    ]);
}

// 8. INITIALIZE APPLICATION
async function initializeApp() {
    try {
        const members = await apiRequest("/members");

        currentMembers = members;

        displayMembers(members);
        updateMemberDropdown(members);
        updateShareOptions(members);
        memberCount.innerText = members.length;

        await Promise.all([
            getExpenses(),
            getBalances(),
            getSettlements()
        ]);

    } catch (error) {
        showMessage("Unable to connect to backend. Start the server first.", "error");
    }
}

initializeApp();
