# AVS Bank -- Frontend Application Testing Guide

A step-by-step walkthrough for testing every feature of the Angular frontend application.
Follow the steps in order -- each section builds on the previous one.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Starting the Frontend](#2-starting-the-frontend)
3. [Application Layout & Navigation](#3-application-layout--navigation)
4. [Test 1 -- Dashboard (Empty State)](#4-test-1--dashboard-empty-state)
5. [Test 2 -- Open Account Page](#5-test-2--open-account-page)
6. [Test 3 -- Create First Account (Savings)](#6-test-3--create-first-account-savings)
7. [Test 4 -- Create Second Account (Current)](#7-test-4--create-second-account-current)
8. [Test 5 -- Accounts List Page](#8-test-5--accounts-list-page)
9. [Test 6 -- Account Detail Page](#9-test-6--account-detail-page)
10. [Test 7 -- Deposit Money](#10-test-7--deposit-money)
11. [Test 8 -- Withdraw Money](#11-test-8--withdraw-money)
12. [Test 9 -- Transfer Money](#12-test-9--transfer-money)
13. [Test 10 -- Dashboard (With Data)](#13-test-10--dashboard-with-data)
14. [Test 11 -- Transaction History Page](#14-test-11--transaction-history-page)
15. [Test 12 -- Validation & Error Handling](#15-test-12--validation--error-handling)
16. [Test 13 -- Quick Actions from Account Detail](#16-test-13--quick-actions-from-account-detail)
17. [Test 14 -- Sidebar Navigation](#17-test-14--sidebar-navigation)
18. [Test 15 -- Responsive Design](#18-test-15--responsive-design)
19. [Complete Feature Checklist](#19-complete-feature-checklist)

---

## 1. Prerequisites

Before testing the frontend, make sure:

1. **Backend services are running** -- all 6 microservices must be up (Config Server, Discovery Server, Account Service, Transaction Service, Notification Service, API Gateway).

   ```bash
   # Start with Docker Compose
   docker-compose up -d --build
   ```

   Wait 60-90 seconds for all services to fully start and register with Eureka.

2. **Verify backend is healthy** -- open http://localhost:8761 to see the Eureka dashboard. You should see ACCOUNT-SERVICE, TRANSACTION-SERVICE, NOTIFICATION-SERVICE, and API-GATEWAY registered.

3. **Frontend is running** -- either via dev server or Docker.

---

## 2. Starting the Frontend

### Option A: Development mode (standalone)

```bash
cd bank-frontend
npm start
```

Opens at **http://localhost:4200**. API calls are proxied to http://localhost:8080 (API Gateway).

### Option B: With Docker Compose

The frontend is included in `docker-compose.yml`. After `docker-compose up -d --build`, the frontend is at **http://localhost:4200**.

---

## 3. Application Layout & Navigation

Open **http://localhost:4200** in your browser.

### What you should see:

```
┌──────────────────────────────────────────────────────────┐
│  ☰  🏦 AVS Bank              Microservices Banking Plat. │  ← Top toolbar (blue gradient)
├──────────┬───────────────────────────────────────────────┤
│          │                                               │
│ Dashboard│          (page content area)                  │
│ Accounts │                                               │
│ Open Acc │                                               │
│ New Txn  │                                               │
│ History  │                                               │
│          │                                               │
│          │                                               │
│ ✅Connect│                                               │
└──────────┴───────────────────────────────────────────────┘
```

### Test the layout:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Look at the top bar | Blue gradient toolbar with "AVS Bank" logo and "Microservices Banking Platform" tagline |
| 2 | Look at the left sidebar | 5 navigation items: Dashboard, Accounts, Open Account, New Transaction, History |
| 3 | Look at sidebar footer | Green "Connected" badge at the bottom of the sidebar |
| 4 | Click the **hamburger menu** (☰) button on the top-left | Sidebar collapses/hides. Click again to re-open. |
| 5 | Notice the active link | The current page link in the sidebar is highlighted (darker background and blue text) |

---

## 4. Test 1 -- Dashboard (Empty State)

**Navigate to:** Click **Dashboard** in the sidebar (or open http://localhost:4200/dashboard)

### What you should see (when no accounts exist):

| Element | Expected |
|---------|----------|
| Page title | "Dashboard" with subtitle "Welcome to AVS Bank" |
| Summary cards (top row) | 4 gradient cards: Total Balance (₹0.00), Active Accounts (0), Recent Transactions (0), Account Types (3) |
| Quick Actions section | 4 buttons: "Open New Account", "New Transaction", "View All Accounts", "Transaction History" |
| Account Overview card | Empty state: "No accounts yet" with an "Open Account" button |
| Recent Transactions card | Empty state: "No transactions yet" with a "New Transaction" button |

### Test interactions:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click **"Open New Account"** quick action button | Navigates to `/accounts/new` (Open Account page) |
| 2 | Go back to Dashboard, click **"Open Account"** inside Account Overview card | Same result -- navigates to `/accounts/new` |
| 3 | Click **"New Transaction"** inside Recent Transactions card | Navigates to `/transactions` (New Transaction page) |

---

## 5. Test 2 -- Open Account Page

**Navigate to:** Click **Open Account** in the sidebar (or http://localhost:4200/accounts/new)

### What you should see:

| Element | Expected |
|---------|----------|
| Page title | "Open New Account" with subtitle |
| Left side -- Form card | Contains: Name field, Account Type selector (3 cards), Initial Deposit field, "Open Account" button |
| Right side -- Info panel | 3 info items: "Secure & Safe", "Instant Activation", "Easy Transfers" |

### Test the form elements:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Look at the Account Type selector | 3 clickable cards: **Savings Account**, **Current Account**, **Fixed Deposit** |
| 2 | "Savings Account" should be pre-selected | The Savings card has a highlighted blue border |
| 3 | Click **Current Account** card | The Current card becomes selected (highlighted border), Savings is deselected |
| 4 | Click **Fixed Deposit** card | The Fixed Deposit card becomes selected |
| 5 | Click back on **Savings Account** | Savings is selected again |
| 6 | Look at the Initial Deposit field | Has a hint text: "Optional — you can start with zero balance" |
| 7 | The **"Open Account"** button should be disabled | Because the Name field is still empty (required) |

---

## 6. Test 3 -- Create First Account (Savings)

**Stay on:** Open Account page (`/accounts/new`)

### Steps:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Type **"Lal Kumar"** in the Account Holder Name field | Text appears in the field, no validation errors |
| 2 | Ensure **Savings Account** is selected | Savings card should have blue border |
| 3 | Enter **10000** in the Initial Deposit field | Number appears in the field |
| 4 | The **"Open Account"** button should now be enabled | Button is clickable (no longer grayed out) |
| 5 | Click **"Open Account"** | Button shows a spinner with "Creating Account..." text |
| 6 | Wait for the response | A **green success toast** appears at the top-right: "Account AVSxxxxxxxxxx created successfully!" |
| 7 | Page auto-redirects | You are taken to the **Account Detail** page for the newly created account |
| 8 | On the Account Detail page | Blue gradient header showing: "Lal Kumar", the account number, "SAVINGS Account", balance ₹10,000.00, status "ACTIVE" |

**Write down the account number** -- you will need it to verify later steps.

---

## 7. Test 4 -- Create Second Account (Current)

**Navigate to:** Click **Open Account** in the sidebar again

### Steps:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Type **"Amit Sharma"** in the Name field | Text appears |
| 2 | Click the **Current Account** card | Current Account card becomes selected (teal highlight) |
| 3 | Enter **5000** in the Initial Deposit field | Number appears |
| 4 | Click **"Open Account"** | Spinner appears, then green success toast, then redirect to Account Detail |
| 5 | On the Account Detail page | Teal/green gradient header showing: "Amit Sharma", account number, "CURRENT Account", balance ₹5,000.00 |

---

## 8. Test 5 -- Accounts List Page

**Navigate to:** Click **Accounts** in the sidebar (or http://localhost:4200/accounts)

### What you should see:

| Element | Expected |
|---------|----------|
| Page title | "Accounts" with subtitle "Manage all your bank accounts" |
| Top-right button | "Open New Account" button |
| Account cards | 2 cards in a grid layout |

### Test the account cards:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Look at Lal Kumar's card | **Blue** gradient top bar with "Savings" label, ACTIVE badge, avatar with "L", account number, balance ₹10,000.00, date |
| 2 | Look at Amit Sharma's card | **Teal/green** gradient top bar with "Current" label, ACTIVE badge, avatar with "A", account number, balance ₹5,000.00 |
| 3 | Hover over any card | Card lifts slightly (shadow increases), right arrow icon moves to the right |
| 4 | Click on **Lal Kumar's card** | Navigates to Lal Kumar's Account Detail page |
| 5 | Go back and click on **Amit Sharma's card** | Navigates to Amit Sharma's Account Detail page |
| 6 | Click **"Open New Account"** button (top-right) | Navigates to Open Account page |

---

## 9. Test 6 -- Account Detail Page

**Navigate to:** Click on Lal Kumar's account from the Accounts list

### What you should see:

```
┌──────────────────────────────────────────────────────────┐
│  [L]  Lal Kumar                     Available Balance    │
│       AVS5B8E30AB66                     ₹10,000.00      │
│       SAVINGS Account                     ACTIVE         │
│  (blue gradient background)                              │
├──────────────────────────────────────────────────────────┤
│  [Deposit] [Withdraw] [Transfer] [All Accounts]          │
├──────────────────┬───────────────────────────────────────┤
│ Account Details  │  Transaction History                   │
│ ─────────────    │  0 transaction(s)                      │
│ Number: AVS...   │                                        │
│ Type: SAVINGS    │  "No transactions yet"                 │
│ Status: ACTIVE   │  "Make your first deposit or transfer" │
│ Opened: ...      │                                        │
│ Updated: ...     │                                        │
└──────────────────┴───────────────────────────────────────┘
```

### Test the elements:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Verify the gradient header | Blue gradient (for SAVINGS), shows name, account number, type, balance, ACTIVE badge |
| 2 | Look at the 4 action buttons below the header | **Deposit** (blue), **Withdraw** (red), **Transfer** (teal), **All Accounts** (outline) |
| 3 | Look at the left panel (Account Details) | Shows: Account Number, Account Type, Status, Opened On date, Last Updated date |
| 4 | Look at the right panel (Transaction History) | Shows "0 transaction(s)" and empty state message |
| 5 | Click **"All Accounts"** button | Navigates back to the Accounts list page |

---

## 10. Test 7 -- Deposit Money

**Navigate to:** Go to Lal Kumar's Account Detail page, then click the **"Deposit"** button

### What you should see:

The **New Transaction** page opens with:
- Transaction type **"Deposit"** pre-selected (green icon highlighted)
- From Account dropdown pre-filled with **Lal Kumar's account**

### Steps:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Verify "Deposit" is selected | The Deposit card has a green highlighted border |
| 2 | Verify "From Account" dropdown | Pre-filled with "Lal Kumar — AVS... (₹10,000.00)" |
| 3 | See the green balance info box | Shows "Available: ₹10,000.00" |
| 4 | No "To Account" dropdown visible | The target account field only appears for Transfers |
| 5 | Enter **2500** in the Amount field | Number appears |
| 6 | Enter **"Salary credit"** in the Description field | Text appears |
| 7 | Click **"Deposit Money"** button (green) | Spinner appears with "Processing..." |
| 8 | Wait for response | **Green success toast**: "Deposit of 2500 completed successfully!" |
| 9 | Auto-redirect | You are taken back to Lal Kumar's Account Detail page |
| 10 | Verify the balance in the header | Now shows **₹12,500.00** (was 10,000 + 2,500) |
| 11 | Verify Transaction History panel | Now shows **1 transaction** -- a DEPOSIT of +₹2,500.00 with green color and COMPLETED badge |

---

## 11. Test 8 -- Withdraw Money

**From Lal Kumar's Account Detail page**, click the **"Withdraw"** button.

### Steps:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Verify "Withdrawal" is pre-selected | The Withdrawal card has a red highlighted border |
| 2 | Verify "From Account" is pre-filled | Lal Kumar's account with balance ₹12,500.00 |
| 3 | Enter **500** in the Amount field | Number appears |
| 4 | Enter **"ATM withdrawal"** in Description | Text appears |
| 5 | Click **"Withdrawal Money"** button (red) | Spinner → success toast → redirect to Account Detail |
| 6 | Verify balance in header | Now shows **₹12,000.00** (12,500 - 500) |
| 7 | Verify Transaction History | Now shows **2 transactions** -- WITHDRAWAL at the top (newest), DEPOSIT below |

---

## 12. Test 9 -- Transfer Money

**From Lal Kumar's Account Detail page**, click the **"Transfer"** button.

### Steps:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Verify "Transfer" is pre-selected | The Transfer card has a blue highlighted border |
| 2 | Verify "From Account" is pre-filled | Lal Kumar's account |
| 3 | A new **"To Account"** dropdown appears | This dropdown only shows when Transfer is selected |
| 4 | Click the "To Account" dropdown | Shows **only other accounts** (Amit Sharma). Lal Kumar's own account is excluded. |
| 5 | Select **"Amit Sharma — AVS..."** | Amit's account is selected |
| 6 | Enter **1000** in Amount | Number appears |
| 7 | Enter **"Rent payment to Amit"** in Description | Text appears |
| 8 | Click **"Transfer Money"** button (blue) | Spinner → success toast → redirect to Account Detail |
| 9 | Verify Lal's balance | Now shows **₹11,000.00** (12,000 - 1,000) |
| 10 | Verify Transaction History | Now shows **3 transactions** -- TRANSFER at top, WITHDRAWAL, DEPOSIT |
| 11 | The TRANSFER entry | Shows amount -₹1,000.00 in blue with "To: {Amit's account number}" |

### Verify Amit received the money:

| # | Action | Expected Result |
|---|--------|-----------------|
| 12 | Click **Accounts** in sidebar | Navigate to Accounts list |
| 13 | Look at Amit Sharma's card | Balance now shows **₹6,000.00** (was 5,000 + 1,000 transfer received) |
| 14 | Click on Amit's card | Opens Amit's Account Detail page |
| 15 | Verify Amit's balance in the header | ₹6,000.00 |

---

## 13. Test 10 -- Dashboard (With Data)

**Navigate to:** Click **Dashboard** in the sidebar

### What you should see now:

| Element | Expected Value |
|---------|---------------|
| **Total Balance** card | ₹17,000.00 (Lal: 11,000 + Amit: 6,000) |
| **Active Accounts** card | 2 |
| **Recent Transactions** card | 3 (or more if you created extra) |
| **Account Types** card | 3 |
| **Account Overview** section | 2 rows: Lal Kumar (SAVINGS, ₹11,000) and Amit Sharma (CURRENT, ₹6,000) |
| **Recent Transactions** section | Up to 10 most recent transactions with colored icons and amounts |

### Test interactions:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Look at Account Overview rows | Each row shows: avatar initial, name, account number + type, balance |
| 2 | Click on **Lal Kumar's row** | Navigates to Lal Kumar's Account Detail page |
| 3 | Go back to Dashboard | |
| 4 | Look at Recent Transactions | Deposit shows green ↓ with +amount, Withdrawal shows red ↑ with -amount, Transfer shows blue ↔ with -amount |
| 5 | Quick Actions buttons still work | All 4 buttons navigate to the correct pages |

---

## 14. Test 11 -- Transaction History Page

**Navigate to:** Click **History** in the sidebar (or http://localhost:4200/transactions/history)

### What you should see initially:

| Element | Expected |
|---------|----------|
| Page title | "Transaction History" with "New Transaction" button on the right |
| Account selector dropdown | A card with "Select Account" dropdown |
| Below the dropdown | Empty state: "Select an account" -- "Choose an account above to view its transaction history" |

### Steps:

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click the **"Select Account"** dropdown | Shows list of all accounts with name, number, and balance |
| 2 | Select **Lal Kumar's account** | Transactions load and display below |
| 3 | **Summary bar** appears | 3 colored boxes: **Deposits** (green, total amount), **Withdrawals** (red, total amount), **Transfers** (blue, total amount) |
| 4 | Below the summary bar | Transaction list card with all 3 transactions, each showing: icon, type badge, transaction ID prefix, description, date, amount, COMPLETED badge |
| 5 | The TRANSFER entry shows | "To: {Amit's account number}" in blue monospace text |

### Test the filters:

| # | Action | Expected Result |
|---|--------|-----------------|
| 6 | Click the **green Deposits** summary box | Only DEPOSIT transactions are shown. The Deposits box gets a highlighted border. |
| 7 | Click the **red Withdrawals** summary box | Only WITHDRAWAL transactions are shown. |
| 8 | Click the **blue Transfers** summary box | Only TRANSFER transactions are shown. |
| 9 | Click the same filter box again | Filter is removed -- all transactions are shown again. |
| 10 | When a filter is active | A **"Clear"** button appears next to the summary boxes. Click it to clear the filter. |
| 11 | Switch account -- select **Amit Sharma** in the dropdown | Shows only Amit's transactions (should be empty or just the received transfer depending on implementation) |

### Test the "New Transaction" button:

| # | Action | Expected Result |
|---|--------|-----------------|
| 12 | Click **"New Transaction"** (top-right) | Navigates to the New Transaction page |

---

## 15. Test 12 -- Validation & Error Handling

### Open Account form validation:

**Navigate to:** Open Account page (`/accounts/new`)

| # | Action | Expected Result |
|---|--------|-----------------|
| 1 | Click directly on the Name field, then click away (blur) | Red error: **"Name is required"** |
| 2 | Type just **"L"** in the Name field | Red error: **"Name must be at least 2 characters"** |
| 3 | Clear the Name field | **"Open Account" button remains disabled** |
| 4 | Enter **-100** in Initial Deposit | Red error: **"Amount cannot be negative"** |
| 5 | Enter a valid name, keep deposit at 0, click "Open Account" | Account is created successfully with balance ₹0.00 |

### Transaction form validation:

**Navigate to:** New Transaction page (`/transactions`)

| # | Action | Expected Result |
|---|--------|-----------------|
| 6 | Don't select any account, try to submit | **Button is disabled** because "From Account" is required |
| 7 | Select an account, leave Amount empty, try clicking submit | **Button is disabled** because Amount is required |
| 8 | Enter **0** in Amount | Red error: **"Amount must be at least 0.01"** |
| 9 | Enter **-50** in Amount | Red error: **"Amount must be at least 0.01"** |
| 10 | Select **Transfer** type without selecting a target account, enter valid amount, click submit | **Red error toast**: "Please select a target account for transfer" |
| 11 | Select an account, choose **Withdrawal**, enter **999999** (more than balance), click submit | **Red error toast** with insufficient balance message |

---

## 16. Test 13 -- Quick Actions from Account Detail

**Navigate to:** Any account's detail page

### Test the action buttons:

| # | Button Clicked | Expected Result |
|---|---------------|-----------------|
| 1 | **Deposit** (blue button) | Goes to `/transactions` with: Transaction type = DEPOSIT pre-selected, Account = current account pre-filled |
| 2 | **Withdraw** (red button) | Goes to `/transactions` with: Transaction type = WITHDRAWAL pre-selected, Account = current account pre-filled |
| 3 | **Transfer** (teal button) | Goes to `/transactions` with: Transaction type = TRANSFER pre-selected, Account = current account pre-filled, "To Account" dropdown visible |
| 4 | **All Accounts** (outline button) | Goes back to the Accounts list page |

These buttons pass query parameters (`?account=AVS...&type=DEPOSIT`) which pre-populate the transaction form.

---

## 17. Test 14 -- Sidebar Navigation

Test every sidebar item to make sure routing works correctly.

| # | Sidebar Item | Route | Page Title | Icon |
|---|-------------|-------|------------|------|
| 1 | **Dashboard** | `/dashboard` | Dashboard | dashboard |
| 2 | **Accounts** | `/accounts` | Accounts | account_balance |
| 3 | **Open Account** | `/accounts/new` | Open New Account | person_add |
| 4 | **New Transaction** | `/transactions` | New Transaction | swap_horiz |
| 5 | **History** | `/transactions/history` | Transaction History | history |

### Also verify:

| # | Action | Expected Result |
|---|--------|-----------------|
| 6 | Click the ☰ hamburger menu | Sidebar collapses (hides) |
| 7 | Click ☰ again | Sidebar re-opens |
| 8 | When on a page, look at the sidebar | The active page's link is highlighted with a darker background |
| 9 | Open http://localhost:4200 (root URL) | Automatically redirects to `/dashboard` |

---

## 18. Test 15 -- Responsive Design

### Test on different screen sizes:

| # | Screen Size | Expected Behavior |
|---|------------|-------------------|
| 1 | **Desktop (1280px+)** | Full sidebar visible, 2-column grids, all elements well-spaced |
| 2 | **Tablet (768-1279px)** | Dashboard grid switches to 1-column, form layouts stack vertically, sidebar can be toggled |
| 3 | **Mobile (below 768px)** | All grids become single column, summary cards stack vertically, toolbar tagline hides, sidebar narrows |

**How to test:** Open browser DevTools (F12) → click the device toggle icon → select different screen sizes, or simply resize your browser window.

---

## 19. Complete Feature Checklist

Use this checklist to confirm you've tested everything:

### Navigation
- [ ] Sidebar shows all 5 menu items
- [ ] Each menu item navigates to the correct page
- [ ] Active page is highlighted in sidebar
- [ ] Hamburger menu toggles sidebar open/closed
- [ ] Root URL (`/`) redirects to Dashboard
- [ ] "AVS Bank" branding and tagline visible in toolbar

### Dashboard
- [ ] Shows 4 summary cards (Total Balance, Active Accounts, Transactions, Account Types)
- [ ] Shows Account Overview with account list
- [ ] Shows Recent Transactions feed
- [ ] Empty state messages when no data
- [ ] Quick Action buttons navigate correctly
- [ ] Clicking an account row goes to Account Detail

### Open Account
- [ ] Form has Name, Account Type selector, Initial Deposit fields
- [ ] Account Type cards are clickable and visually selectable
- [ ] Savings is pre-selected by default
- [ ] Validation: Name required, min 2 chars, deposit non-negative
- [ ] Submit button disabled when form is invalid
- [ ] Success: Green toast notification and redirect to Account Detail
- [ ] Info panel shows on the right side

### Accounts List
- [ ] Shows all accounts as styled cards
- [ ] Each card shows: account type with color, status badge, name, number, balance, date
- [ ] Cards are color-coded (blue=Savings, teal=Current, orange=Fixed Deposit)
- [ ] Clicking a card navigates to Account Detail
- [ ] Hover effect (lift + arrow movement)
- [ ] "Open New Account" button in top-right

### Account Detail
- [ ] Full-width gradient header (color matches account type)
- [ ] Shows: Name, Account Number, Type, Balance, Status
- [ ] 4 action buttons: Deposit, Withdraw, Transfer, All Accounts
- [ ] Left panel: Account Details (Number, Type, Status, Dates)
- [ ] Right panel: Transaction History for that account
- [ ] Each transaction shows icon, type, description, date, amount, status

### New Transaction
- [ ] 3 transaction type cards: Deposit (green), Withdrawal (red), Transfer (blue)
- [ ] Clicking a type card selects it with colored border
- [ ] "From Account" dropdown lists all accounts with balance
- [ ] Selecting an account shows green balance info box
- [ ] "To Account" dropdown ONLY appears when Transfer is selected
- [ ] "To Account" excludes the source account
- [ ] Amount validation: required, min 0.01
- [ ] Submit button changes color to match transaction type
- [ ] Success: Toast notification and redirect to Account Detail
- [ ] Error: Red toast notification with error message
- [ ] Pre-fill works when navigating from Account Detail buttons
- [ ] Quick Tips info panel on the right

### Transaction History
- [ ] Account selector dropdown at the top
- [ ] Empty state when no account selected
- [ ] Summary bar appears after selecting an account (Deposits, Withdrawals, Transfers totals)
- [ ] Clicking a summary box filters transactions by that type
- [ ] Clicking the same box again removes the filter
- [ ] "Clear" button appears when a filter is active
- [ ] Transaction list shows: icon, type, ID prefix, description, target account (for transfers), date, amount, status badge
- [ ] Switching accounts loads different transactions
- [ ] "New Transaction" button in top-right

### Toast Notifications
- [ ] Green toast on success (account creation, transaction)
- [ ] Red toast on error (validation failure, insufficient balance)
- [ ] Toasts appear at top-right and auto-dismiss

### Responsive
- [ ] Layout adapts for desktop, tablet, and mobile widths
- [ ] Sidebar toggles on smaller screens
- [ ] Grids stack vertically on narrow screens
