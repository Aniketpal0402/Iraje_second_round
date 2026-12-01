
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Temporary backend storage
let members = [];
let expenses = [];

let nextMemberId = 1;
let nextExpenseId = 1;

// Convert paise into rupees
function toRupees(paise) {
    return paise / 100;
}

// Normalize names
function normalize(value) {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
}

// GET: All members
app.get("/api/members", (req, res) => {
    res.json(members);
});

// POST: Add member
app.post("/api/members", (req, res) => {
    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
            message: "Member name cannot be empty"
        });
    }

    const cleanName = name.trim().replace(/\s+/g, " ");

    const exists = members.some(
        member => normalize(member.name) === normalize(cleanName)
    );

    if (exists) {
        return res.status(409).json({
            message: "Member already exists"
        });
    }

    const newMember = {
        id: nextMemberId++,
        name: cleanName
    };

    members.push(newMember);

    res.status(201).json({
        message: "Member added successfully",
        member: newMember
    });
});

// GET: All expenses
app.get("/api/expenses", (req, res) => {
    const result = expenses.map(expense => ({
        ...expense,
        amount: toRupees(expense.amountPaise),
        shares: expense.shares.map(share => ({
            memberId: share.memberId,
            amount: toRupees(share.amountPaise)
        }))
    }));

    res.json(result);
});

// POST: Add expense
app.post("/api/expenses", (req, res) => {
    const { description, amount, paidBy, sharedBy } = req.body;

    // Validate description
    if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
            message: "Description cannot be empty"
        });
    }

    // Validate amount
    const numericAmount = Number(amount);

    if (
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0
    ) {
        return res.status(400).json({
            message: "Amount must be positive"
        });
    }

    // Convert amount to integer paise
    const amountPaise = Math.round(numericAmount * 100);

    if (amountPaise <= 0) {
        return res.status(400).json({
            message: "Amount must be at least ₹0.01"
        });
    }

    // Validate payer
    const payer = members.find(
        member => member.id === Number(paidBy)
    );

    if (!payer) {
        return res.status(400).json({
            message: "Invalid payer"
        });
    }

    // Validate sharers
    if (!Array.isArray(sharedBy) || sharedBy.length === 0) {
        return res.status(400).json({
            message: "At least one member must share the expense"
        });
    }

    const uniqueSharers = [...new Set(sharedBy.map(Number))];

    if (uniqueSharers.some(id => !members.some(member => member.id === id))) {
        return res.status(400).json({
            message: "One or more selected members are invalid"
        });
    }

    // Equal split in paise
    const numberOfSharers = uniqueSharers.length;
    const baseShare = Math.floor(amountPaise / numberOfSharers);
    const remainder = amountPaise - (baseShare * numberOfSharers);

    const shares = uniqueSharers.map(memberId => ({
        memberId,
        amountPaise: baseShare
    }));

    // Give leftover paisa to payer if they share.
    // Otherwise give it to the first sharer.
    const remainderReceiver = uniqueSharers.includes(payer.id)
        ? payer.id
        : uniqueSharers[0];

    const receiverShare = shares.find(
        share => share.memberId === remainderReceiver
    );

    receiverShare.amountPaise += remainder;

    // Create expense
    const newExpense = {
        id: nextExpenseId++,
        description: description.trim(),
        amountPaise,
        paidBy: payer.id,
        sharedBy: uniqueSharers,
        shares,
        createdAt: new Date().toISOString()
    };

    expenses.push(newExpense);

    res.status(201).json({
        message: "Expense added successfully",
        expense: {
            ...newExpense,
            amount: toRupees(amountPaise),
            shares: shares.map(share => ({
                memberId: share.memberId,
                amount: toRupees(share.amountPaise)
            }))
        }
    });
});

// Calculate balances
function calculateBalances() {
    const balanceMap = new Map();

    members.forEach(member => {
        balanceMap.set(member.id, 0);
    });

    expenses.forEach(expense => {
        // Payer gets credit for the full amount paid
        balanceMap.set(
            expense.paidBy,
            balanceMap.get(expense.paidBy) + expense.amountPaise
        );

        // Each sharer owes their share
        expense.shares.forEach(share => {
            balanceMap.set(
                share.memberId,
                balanceMap.get(share.memberId) - share.amountPaise
            );
        });
    });

    return members.map(member => ({
        memberId: member.id,
        name: member.name,
        balancePaise: balanceMap.get(member.id),
        balance: toRupees(balanceMap.get(member.id))
    }));
}

// GET: Balances
app.get("/api/balances", (req, res) => {
    res.json(calculateBalances());
});

// GET: Settle-up payments
app.get("/api/settlements", (req, res) => {
    const balances = calculateBalances();

    const creditors = balances
        .filter(person => person.balancePaise > 0)
        .map(person => ({
            ...person,
            remaining: person.balancePaise
        }));

    const debtors = balances
        .filter(person => person.balancePaise < 0)
        .map(person => ({
            ...person,
            remaining: Math.abs(person.balancePaise)
        }));

    const settlements = [];

    let i = 0;
    let j = 0;

    // Match debtors with creditors
    while (i < debtors.length && j < creditors.length) {
        const payment = Math.min(
            debtors[i].remaining,
            creditors[j].remaining
        );

        settlements.push({
            from: debtors[i].name,
            to: creditors[j].name,
            amountPaise: payment,
            amount: toRupees(payment)
        });

        debtors[i].remaining -= payment;
        creditors[j].remaining -= payment;

        if (debtors[i].remaining === 0) {
            i++;
        }

        if (creditors[j].remaining === 0) {
            j++;
        }
    }

    res.json(settlements);
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
