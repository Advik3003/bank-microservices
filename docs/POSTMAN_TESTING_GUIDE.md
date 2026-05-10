# AVS Bank -- Postman Testing Guide

This document walks you through testing every API endpoint in the AVS Bank application.
Tests are organized as a real banking scenario so you can understand what each request does,
what it tests, and what happens behind the scenes.

---

## Table of Contents

1. [Setup](#1-setup)
2. [Test Scenario Overview](#2-test-scenario-overview)
3. [Phase 1 -- Infrastructure Verification](#3-phase-1--infrastructure-verification)
4. [Phase 2 -- Account Management](#4-phase-2--account-management)
5. [Phase 3 -- Transactions](#5-phase-3--transactions)
6. [Phase 4 -- Verify Balances After Transactions](#6-phase-4--verify-balances-after-transactions)
7. [Phase 5 -- Error and Validation Testing](#7-phase-5--error-and-validation-testing)
8. [Phase 6 -- Kafka Event Verification](#8-phase-6--kafka-event-verification)
9. [Phase 7 -- API Gateway Routing Verification](#9-phase-7--api-gateway-routing-verification)
10. [Complete API Reference](#10-complete-api-reference)
11. [Request/Response Field Reference](#11-requestresponse-field-reference)
12. [Testing with PowerShell / cURL](#12-testing-with-powershell--curl)

---

## 1. Setup

### Base URL

| Environment | Base URL |
|-------------|----------|
| Docker Compose (via Gateway) | `http://localhost:8080` |
| Docker Compose (direct to account-service) | `http://localhost:8081` |
| Docker Compose (direct to transaction-service) | `http://localhost:8082` |
| LocalStack (via Gateway) | `http://localhost:8080` |
| Kubernetes local (via Gateway) | `http://localhost:8080` |
| AWS Production | `http://<ELB-DNS>` |

All tests below use `http://localhost:8080` (via API Gateway). Replace with your base URL if different.

### Postman Environment Variables (recommended)

Create a Postman environment called **AVS Bank Local** with these variables:

| Variable | Initial Value | Description |
|----------|--------------|-------------|
| `base_url` | `http://localhost:8080` | API Gateway URL |
| `account_number_1` | _(leave empty)_ | Will be set after creating first account |
| `account_number_2` | _(leave empty)_ | Will be set after creating second account |
| `transaction_id` | _(leave empty)_ | Will be set after first transaction |

Use `{{base_url}}` in all request URLs so you can switch environments easily.

### Headers for all POST / PUT requests

```
Content-Type: application/json
```

---

## 2. Test Scenario Overview

We will simulate a complete banking story:

```
Story:
  1. Lal Kumar opens a SAVINGS account with Rs 10,000
  2. Amit Sharma opens a CURRENT account with Rs 5,000
  3. Lal receives a salary deposit of Rs 2,500
  4. Lal withdraws Rs 500 from ATM
  5. Lal transfers Rs 1,000 to Amit for rent
  6. We verify final balances:
     - Lal:  10,000 + 2,500 - 500 - 1,000 = 11,000
     - Amit: 5,000 + 1,000 = 6,000
  7. We test error cases (invalid data, insufficient balance, etc.)
```

### What are we actually testing?

| Test Area | What it proves |
|-----------|---------------|
| Account creation | JPA persistence to PostgreSQL works, account number generation works |
| Account retrieval | Database queries work, REST serialization works |
| Deposits | transaction-service calls account-service via Eureka, balance updates correctly |
| Withdrawals | Negative balance check works, inter-service REST calls work |
| Transfers | Two account balances update atomically, Kafka event published |
| Kafka events | notification-service receives and processes transaction events |
| API Gateway | Routing from gateway to correct backend service works |
| Validation | Spring validation annotations reject bad input |
| Error handling | Proper error responses for not-found, insufficient balance, etc. |

---

## 3. Phase 1 -- Infrastructure Verification

Before testing APIs, verify all services are running.

### Test 1.1: Config Server Health

```
GET http://localhost:8888/actuator/health
```

**What we're testing:** Config Server started and is serving configuration to other services.

**Expected response (200 OK):**
```json
{
  "status": "UP"
}
```

---

### Test 1.2: Eureka Discovery Server Dashboard

```
GET http://localhost:8761/actuator/health
```

**What we're testing:** Eureka is running and services can register with it.

**Expected response (200 OK):**
```json
{
  "status": "UP"
}
```

You can also open **http://localhost:8761** in your browser to see the Eureka dashboard. You should see these services registered:
- ACCOUNT-SERVICE
- TRANSACTION-SERVICE
- NOTIFICATION-SERVICE
- API-GATEWAY

---

### Test 1.3: Account Service Health (direct)

```
GET http://localhost:8081/actuator/health
```

**What we're testing:** Account service is up, connected to PostgreSQL, and registered with Eureka.

---

### Test 1.4: Transaction Service Health (direct)

```
GET http://localhost:8082/actuator/health
```

**What we're testing:** Transaction service is up, connected to PostgreSQL and Kafka, and registered with Eureka.

---

### Test 1.5: API Gateway Health

```
GET http://localhost:8080/actuator/health
```

**What we're testing:** API Gateway is running and ready to route requests.

---

### Test 1.6: Verify Config Server Serves Config

```
GET http://localhost:8888/account-service/default
```

**What we're testing:** Config Server returns the externalized YAML configuration for account-service (database URL, Kafka settings, Eureka URL). If this fails, all services will fail to start because they pull config from here.

**Expected response (200 OK):** A JSON containing the config-repo YAML content for `account-service`.

---

## 4. Phase 2 -- Account Management

### Test 2.1: Create Savings Account (Lal Kumar)

```
POST {{base_url}}/api/accounts
Content-Type: application/json
```

**Body:**
```json
{
  "accountHolderName": "Lal Kumar",
  "accountType": "SAVINGS",
  "initialDeposit": 10000.00
}
```

**What we're testing:**
- Account creation REST endpoint works
- JPA entity is persisted to `account_db` in PostgreSQL
- Unique account number (format `AVSxxxxxxxxxx`) is auto-generated
- `initialDeposit` is set as the opening balance
- Status defaults to `ACTIVE`
- `createdAt` and `updatedAt` timestamps are auto-set
- Kafka event `CREATED` is published to `account-events` topic

**Expected response (201 Created):**
```json
{
  "id": 1,
  "accountNumber": "AVS5B8E30AB66",
  "accountHolderName": "Lal Kumar",
  "accountType": "SAVINGS",
  "balance": 10000.00,
  "status": "ACTIVE",
  "createdAt": "2026-04-01T14:14:03",
  "updatedAt": "2026-04-01T14:14:03"
}
```

> **After this test:** Copy the `accountNumber` value from the response and save it as Postman variable `account_number_1`. You will need it for all later tests.

---

### Test 2.2: Create Current Account (Amit Sharma)

```
POST {{base_url}}/api/accounts
Content-Type: application/json
```

**Body:**
```json
{
  "accountHolderName": "Amit Sharma",
  "accountType": "CURRENT",
  "initialDeposit": 5000.00
}
```

**What we're testing:** Same as Test 2.1 but with `CURRENT` account type to verify the enum is handled correctly.

**Expected response (201 Created):**
```json
{
  "id": 2,
  "accountNumber": "AVSFE186FB3EC",
  "accountHolderName": "Amit Sharma",
  "accountType": "CURRENT",
  "balance": 5000.00,
  "status": "ACTIVE",
  "createdAt": "2026-04-01T14:14:21",
  "updatedAt": "2026-04-01T14:14:21"
}
```

> **After this test:** Save `accountNumber` as Postman variable `account_number_2`.

---

### Test 2.3: Create Account with No Initial Deposit

```
POST {{base_url}}/api/accounts
Content-Type: application/json
```

**Body:**
```json
{
  "accountHolderName": "Priya Singh",
  "accountType": "FIXED_DEPOSIT"
}
```

**What we're testing:** Account creation works when `initialDeposit` is omitted. Balance should default to `0.00`.

**Expected response (201 Created):**
```json
{
  "id": 3,
  "accountNumber": "AVS...",
  "accountHolderName": "Priya Singh",
  "accountType": "FIXED_DEPOSIT",
  "balance": 0.00,
  "status": "ACTIVE",
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

### Test 2.4: List All Accounts

```
GET {{base_url}}/api/accounts
```

**What we're testing:** The list endpoint returns all accounts from the database.

**Expected response (200 OK):** A JSON array containing all accounts created so far.

**Verify:** Array length matches the number of accounts you have created (e.g., 3 if you ran Tests 2.1, 2.2, 2.3).

---

### Test 2.5: Get Account by Database ID

```
GET {{base_url}}/api/accounts/1
```

**What we're testing:** Lookup by primary key (auto-increment ID) works.

**Expected response (200 OK):** Lal Kumar's account details.

---

### Test 2.6: Get Account by Account Number

```
GET {{base_url}}/api/accounts/number/{{account_number_1}}
```

**What we're testing:** Lookup by the unique account number string works. This is the same endpoint that transaction-service calls internally when processing transactions.

**Expected response (200 OK):** Lal Kumar's account details.

---

## 5. Phase 3 -- Transactions

### Test 3.1: Deposit Money (Salary Credit)

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "DEPOSIT",
  "amount": 2500.00,
  "description": "Salary credit"
}
```

**What we're testing:**
- Transaction creation works
- transaction-service calls account-service via Eureka (`@LoadBalanced RestTemplate`) to update balance
- account-service adds 2,500 to Lal's balance (10,000 + 2,500 = 12,500)
- Transaction record is saved to `transaction_db`
- Kafka event `TransactionEvent` is published to `txn-events` topic
- notification-service receives the event and logs a notification

**What happens behind the scenes:**
```
Postman
  -> API Gateway (port 8080)
    -> transaction-service (port 8082)
      -> REST call to account-service (via Eureka):
         PUT /api/accounts/number/{accNum}/balance?amount=2500
      -> Save Transaction record to transaction_db
      -> Publish TransactionEvent to Kafka topic "txn-events"
         -> notification-service consumes the event and logs notification
```

**Expected response (201 Created):**
```json
{
  "id": 1,
  "transactionId": "e90e344e-1c40-42d8-b36b-ef84493e9730",
  "accountNumber": "AVS5B8E30AB66",
  "type": "DEPOSIT",
  "amount": 2500.00,
  "targetAccountNumber": null,
  "description": "Salary credit",
  "status": "COMPLETED",
  "createdAt": "2026-04-01T14:14:36"
}
```

> **After this test:** Save `transactionId` as Postman variable `transaction_id`.

---

### Test 3.2: Withdraw Money (ATM Withdrawal)

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "WITHDRAWAL",
  "amount": 500.00,
  "description": "ATM withdrawal"
}
```

**What we're testing:**
- Withdrawal deducts money from the account (12,500 - 500 = 12,000)
- transaction-service sends a negative amount to account-service (`amount=-500`)
- Balance check passes (sufficient funds exist)

**Expected response (201 Created):**
```json
{
  "id": 2,
  "transactionId": "...",
  "accountNumber": "{{account_number_1}}",
  "type": "WITHDRAWAL",
  "amount": 500.00,
  "targetAccountNumber": null,
  "description": "ATM withdrawal",
  "status": "COMPLETED",
  "createdAt": "..."
}
```

---

### Test 3.3: Transfer Money Between Accounts (Rent Payment)

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "TRANSFER",
  "amount": 1000.00,
  "targetAccountNumber": "{{account_number_2}}",
  "description": "Rent payment to Amit"
}
```

**What we're testing:**
- Transfer deducts from source account (12,000 - 1,000 = 11,000)
- Transfer adds to target account (5,000 + 1,000 = 6,000)
- transaction-service makes **TWO** REST calls to account-service:
  1. `PUT /api/accounts/number/{source}/balance?amount=-1000` (deduct from Lal)
  2. `PUT /api/accounts/number/{target}/balance?amount=1000` (credit to Amit)
- Transaction record is saved, Kafka event includes `targetAccountNumber`

**What happens behind the scenes:**
```
transaction-service:
  1. Call account-service: deduct 1000 from Lal's account
  2. Call account-service: add 1000 to Amit's account
  3. Save Transaction(type=TRANSFER) to transaction_db
  4. Publish TransactionEvent to Kafka "txn-events"
  5. notification-service logs: "Transfer To: {{account_number_2}}"
```

**Expected response (201 Created):**
```json
{
  "id": 3,
  "transactionId": "...",
  "accountNumber": "{{account_number_1}}",
  "type": "TRANSFER",
  "amount": 1000.00,
  "targetAccountNumber": "{{account_number_2}}",
  "description": "Rent payment to Amit",
  "status": "COMPLETED",
  "createdAt": "..."
}
```

---

### Test 3.4: Get Transaction by Transaction ID

```
GET {{base_url}}/api/transactions/{{transaction_id}}
```

Use the `transactionId` (UUID string) saved from Test 3.1.

**What we're testing:** Transaction lookup by UUID works.

**Expected response (200 OK):** The deposit transaction details from Test 3.1.

---

### Test 3.5: Get Transaction History for an Account

```
GET {{base_url}}/api/transactions/account/{{account_number_1}}
```

**What we're testing:** All transactions for a given account are returned, ordered newest first.

**Expected response (200 OK):** An array of 3 transactions in reverse chronological order.

**Verify:**
- Array length is `3`
- First element has `"type": "TRANSFER"` (newest)
- Second element has `"type": "WITHDRAWAL"`
- Third element has `"type": "DEPOSIT"` (oldest)

---

## 6. Phase 4 -- Verify Balances After Transactions

### Test 4.1: Verify Lal Kumar's Final Balance

```
GET {{base_url}}/api/accounts/number/{{account_number_1}}
```

**What we're testing:** After all transactions, the balance is mathematically correct.

**Expected balance calculation:**
```
Starting balance:    10,000.00
+ Deposit:            2,500.00
- Withdrawal:           500.00
- Transfer:           1,000.00
──────────────────────────────
= Final balance:     11,000.00
```

**Verify:** The `balance` field in the response equals `11000.00`.

---

### Test 4.2: Verify Amit Sharma's Final Balance

```
GET {{base_url}}/api/accounts/number/{{account_number_2}}
```

**Expected balance calculation:**
```
Starting balance:     5,000.00
+ Transfer received:  1,000.00
──────────────────────────────
= Final balance:      6,000.00
```

**Verify:** The `balance` field in the response equals `6000.00`.

---

## 7. Phase 5 -- Error and Validation Testing

These tests verify the application handles bad input correctly.

### Test 5.1: Create Account -- Missing accountHolderName

```
POST {{base_url}}/api/accounts
Content-Type: application/json
```

**Body:**
```json
{
  "accountType": "SAVINGS",
  "initialDeposit": 5000
}
```

**What we're testing:** `accountHolderName` is annotated with `@NotBlank` -- the server should reject the request.

**Expected response: 400 Bad Request**

---

### Test 5.2: Create Account -- Missing accountType

```
POST {{base_url}}/api/accounts
Content-Type: application/json
```

**Body:**
```json
{
  "accountHolderName": "Test User",
  "initialDeposit": 1000
}
```

**What we're testing:** `accountType` is annotated with `@NotNull` -- the server should reject the request.

**Expected response: 400 Bad Request**

---

### Test 5.3: Create Account -- Invalid Account Type

```
POST {{base_url}}/api/accounts
Content-Type: application/json
```

**Body:**
```json
{
  "accountHolderName": "Test User",
  "accountType": "INVALID_TYPE",
  "initialDeposit": 1000
}
```

**What we're testing:** Invalid enum value is rejected. Valid values: `SAVINGS`, `CURRENT`, `FIXED_DEPOSIT`.

**Expected response: 400 Bad Request**

---

### Test 5.4: Get Account -- Non-Existent ID

```
GET {{base_url}}/api/accounts/99999
```

**What we're testing:** Requesting a non-existent account returns an error.

**Expected response: 500 Internal Server Error** with message `"Account not found with id: 99999"`

---

### Test 5.5: Get Account -- Non-Existent Account Number

```
GET {{base_url}}/api/accounts/number/AVSNOTEXIST123
```

**What we're testing:** Requesting a non-existent account number returns an error.

**Expected response: 500 Internal Server Error** with message `"Account not found: AVSNOTEXIST123"`

---

### Test 5.6: Transaction -- Missing Account Number

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "type": "DEPOSIT",
  "amount": 1000
}
```

**What we're testing:** `accountNumber` is annotated with `@NotBlank` -- the server should reject the request.

**Expected response: 400 Bad Request**

---

### Test 5.7: Transaction -- Zero Amount

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "DEPOSIT",
  "amount": 0
}
```

**What we're testing:** `amount` is annotated with `@DecimalMin("0.01")` -- zero is not allowed.

**Expected response: 400 Bad Request**

---

### Test 5.8: Transaction -- Negative Amount

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "DEPOSIT",
  "amount": -500
}
```

**What we're testing:** Negative amounts are rejected by `@DecimalMin("0.01")`.

**Expected response: 400 Bad Request**

---

### Test 5.9: Withdrawal -- Insufficient Balance

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "WITHDRAWAL",
  "amount": 999999.00,
  "description": "Attempting to withdraw more than balance"
}
```

**What we're testing:** account-service checks `newBalance >= 0` before allowing withdrawal. This should fail because Lal only has 11,000.

**Expected response: 500 Internal Server Error** with message `"Insufficient balance in account: ..."`

---

### Test 5.10: Transfer -- Missing Target Account

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "TRANSFER",
  "amount": 100.00,
  "description": "Transfer without target"
}
```

**What we're testing:** transaction-service checks that `targetAccountNumber` is provided for transfers before processing.

**Expected response: 500 Internal Server Error** with message `"Target account is required for transfers"`

---

### Test 5.11: Transfer -- Non-Existent Target Account

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "{{account_number_1}}",
  "type": "TRANSFER",
  "amount": 100.00,
  "targetAccountNumber": "AVSNOTEXIST123",
  "description": "Transfer to non-existent account"
}
```

**What we're testing:** transaction-service calls account-service which throws "Account not found" for the target account.

**Expected response: 500 Internal Server Error**

---

### Test 5.12: Transaction -- Non-Existent Source Account

```
POST {{base_url}}/api/transactions
Content-Type: application/json
```

**Body:**
```json
{
  "accountNumber": "AVSFAKEACCOUNT",
  "type": "DEPOSIT",
  "amount": 1000.00,
  "description": "Deposit to non-existent account"
}
```

**What we're testing:** transaction-service's REST call to account-service fails because the source account does not exist.

**Expected response: 500 Internal Server Error**

---

## 8. Phase 6 -- Kafka Event Verification

You cannot verify Kafka events directly from Postman, but after running the successful transaction tests (3.1, 3.2, 3.3), you should verify that notification-service received and processed the events.

### Step 1: Check notification-service logs

**If running with Docker Compose (without LocalStack):**
```bash
docker logs notification-service --tail=50
```

**If running with LocalStack:**
```bash
docker logs ls-notification-service --tail=50
```

**What you should see for each successful transaction:**
```
========== NOTIFICATION ==========
Transaction ID : e90e344e-1c40-42d8-b36b-ef84493e9730
Account        : AVS5B8E30AB66
Type           : DEPOSIT
Amount         : 2500
Status         : COMPLETED
Timestamp      : 2026-04-01T14:14:36
==================================
```

For transfers, you will also see:
```
Transfer To    : AVSFE186FB3EC
```

### Step 2: Count notifications

You should see exactly **one** notification block for each successful transaction from Phase 3. If you ran Tests 3.1, 3.2, and 3.3 successfully, there should be **3** notification blocks.

### Step 3: Read raw Kafka messages (optional)

**Docker Compose:**
```bash
docker exec -it kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic txn-events --from-beginning
```

**LocalStack:**
```bash
docker exec -it ls-kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic txn-events --from-beginning
```

This prints the raw JSON events on the `txn-events` topic.

---

## 9. Phase 7 -- API Gateway Routing Verification

### Test 7.1: Access account-service through Gateway

```
GET http://localhost:8080/api/accounts
```

**What we're testing:** API Gateway routes `/api/accounts/**` to `account-service` via Eureka service discovery.

---

### Test 7.2: Access transaction-service through Gateway

```
GET http://localhost:8080/api/transactions/account/{{account_number_1}}
```

**What we're testing:** API Gateway routes `/api/transactions/**` to `transaction-service` via Eureka service discovery.

---

### Test 7.3: Compare direct access vs gateway access

Run the same request on both URLs and verify identical responses:

| Direct (bypasses gateway) | Via Gateway |
|--------------------------|-------------|
| `GET http://localhost:8081/api/accounts` | `GET http://localhost:8080/api/accounts` |
| `GET http://localhost:8082/api/transactions/account/{{account_number_1}}` | `GET http://localhost:8080/api/transactions/account/{{account_number_1}}` |

**What we're testing:** The gateway acts as a transparent proxy -- responses should be identical.

---

## 10. Complete API Reference

### Account Service (`/api/accounts`)

| # | Method | URL | Request Body | Response | Description |
|---|--------|-----|-------------|----------|-------------|
| 1 | `POST` | `/api/accounts` | `AccountRequest` JSON | 201 + `AccountResponse` | Create a new bank account |
| 2 | `GET` | `/api/accounts` | -- | 200 + `AccountResponse[]` | List all accounts |
| 3 | `GET` | `/api/accounts/{id}` | -- | 200 + `AccountResponse` | Get account by database ID |
| 4 | `GET` | `/api/accounts/number/{accountNumber}` | -- | 200 + `AccountResponse` | Get account by account number |
| 5 | `PUT` | `/api/accounts/number/{accountNumber}/balance?amount={n}` | -- | 200 + `AccountResponse` | Update balance (used internally by transaction-service) |

### Transaction Service (`/api/transactions`)

| # | Method | URL | Request Body | Response | Description |
|---|--------|-----|-------------|----------|-------------|
| 6 | `POST` | `/api/transactions` | `TransactionRequest` JSON | 201 + `TransactionResponse` | Process a new transaction |
| 7 | `GET` | `/api/transactions/account/{accountNumber}` | -- | 200 + `TransactionResponse[]` | Get transaction history by account |
| 8 | `GET` | `/api/transactions/{transactionId}` | -- | 200 + `TransactionResponse` | Get single transaction by UUID |

---

## 11. Request/Response Field Reference

### AccountRequest (POST body for creating accounts)

| Field | Type | Required | Validation | Allowed Values |
|-------|------|----------|-----------|----------------|
| `accountHolderName` | String | Yes | `@NotBlank` | Any non-empty string |
| `accountType` | String | Yes | `@NotNull` | `SAVINGS`, `CURRENT`, `FIXED_DEPOSIT` |
| `initialDeposit` | Number | No | -- | Any number (defaults to `0.00` if omitted) |

### AccountResponse (returned by all account endpoints)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Number | Database primary key (auto-increment) |
| `accountNumber` | String | Unique auto-generated identifier (e.g., `AVS5B8E30AB66`) |
| `accountHolderName` | String | Account holder's full name |
| `accountType` | String | `SAVINGS` / `CURRENT` / `FIXED_DEPOSIT` |
| `balance` | Number | Current balance (decimal) |
| `status` | String | `ACTIVE` / `INACTIVE` / `CLOSED` |
| `createdAt` | String | ISO timestamp of account creation |
| `updatedAt` | String | ISO timestamp of last modification |

### TransactionRequest (POST body for creating transactions)

| Field | Type | Required | Validation | Allowed Values |
|-------|------|----------|-----------|----------------|
| `accountNumber` | String | Yes | `@NotBlank` | Must be an existing account number |
| `type` | String | Yes | `@NotNull` | `DEPOSIT`, `WITHDRAWAL`, `TRANSFER` |
| `amount` | Number | Yes | `@DecimalMin("0.01")` | Must be greater than 0 |
| `targetAccountNumber` | String | Only for `TRANSFER` | -- | Must be an existing account number |
| `description` | String | No | -- | Any string (free text) |

### TransactionResponse (returned by all transaction endpoints)

| Field | Type | Description |
|-------|------|-------------|
| `id` | Number | Database primary key (auto-increment) |
| `transactionId` | String | UUID (e.g., `e90e344e-1c40-42d8-b36b-...`) |
| `accountNumber` | String | Source account number |
| `type` | String | `DEPOSIT` / `WITHDRAWAL` / `TRANSFER` |
| `amount` | Number | Transaction amount (always positive in response) |
| `targetAccountNumber` | String | Target account (only for transfers, otherwise `null`) |
| `description` | String | User-provided description |
| `status` | String | `COMPLETED` / `FAILED` / `PENDING` |
| `createdAt` | String | ISO timestamp of transaction |

---

## 12. Testing with PowerShell / cURL

If you don't have Postman, you can test using PowerShell (`Invoke-RestMethod`) or cURL.

### PowerShell Examples (Windows)

**Create Account:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/accounts" -Method POST -ContentType "application/json" -Body '{"accountHolderName":"Lal Kumar","accountType":"SAVINGS","initialDeposit":10000}'
```

**List All Accounts:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/accounts" -Method GET
```

**Get Account by Number:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/accounts/number/AVS5B8E30AB66" -Method GET
```

**Deposit Money:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/transactions" -Method POST -ContentType "application/json" -Body '{"accountNumber":"AVS5B8E30AB66","type":"DEPOSIT","amount":2500,"description":"Salary credit"}'
```

**Withdraw Money:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/transactions" -Method POST -ContentType "application/json" -Body '{"accountNumber":"AVS5B8E30AB66","type":"WITHDRAWAL","amount":500,"description":"ATM withdrawal"}'
```

**Transfer Money:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/transactions" -Method POST -ContentType "application/json" -Body '{"accountNumber":"AVS5B8E30AB66","type":"TRANSFER","amount":1000,"targetAccountNumber":"AVSFE186FB3EC","description":"Rent payment"}'
```

**Get Transaction History:**
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/transactions/account/AVS5B8E30AB66" -Method GET
```

### cURL Examples (Linux / Mac / Git Bash)

**Create Account:**
```bash
curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{"accountHolderName":"Lal Kumar","accountType":"SAVINGS","initialDeposit":10000}'
```

**List All Accounts:**
```bash
curl http://localhost:8080/api/accounts
```

**Deposit Money:**
```bash
curl -X POST http://localhost:8080/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"accountNumber":"AVS5B8E30AB66","type":"DEPOSIT","amount":2500,"description":"Salary credit"}'
```

**Transfer Money:**
```bash
curl -X POST http://localhost:8080/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"accountNumber":"AVS5B8E30AB66","type":"TRANSFER","amount":1000,"targetAccountNumber":"AVSFE186FB3EC","description":"Rent payment"}'
```

> **Note:** Replace the account numbers in the examples above with the actual account numbers you received when creating accounts.
