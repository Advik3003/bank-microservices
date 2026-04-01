# AVS Bank -- Architecture & Services Guide

This document explains every service and technology in the AVS Bank project -- what it does, why we chose it, and how everything connects.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [Service Catalog](#3-service-catalog)
4. [Technology Stack -- What and Why](#4-technology-stack--what-and-why)
5. [Data Flow -- End to End](#5-data-flow--end-to-end)
6. [Project Structure](#6-project-structure)
7. [Configuration Management](#7-configuration-management)
8. [Kafka Topics and Events](#8-kafka-topics-and-events)
9. [Database Schema](#9-database-schema)
10. [REST API Reference](#10-rest-api-reference)
11. [Docker and Container Strategy](#11-docker-and-container-strategy)
12. [Kubernetes Architecture](#12-kubernetes-architecture)
13. [AWS Production Architecture](#13-aws-production-architecture)
14. [Design Decisions](#14-design-decisions)

---

## 1. Project Overview

AVS Bank is a microservices-based banking application that demonstrates how real-world banking systems are structured. It handles:

- **Account management** -- creating and managing bank accounts
- **Transactions** -- deposits, withdrawals, and transfers between accounts
- **Notifications** -- real-time event-driven alerts for completed transactions

The system is built to run in two environments:
- **Local** -- Docker Compose or Docker Desktop Kubernetes
- **Production** -- AWS EKS with managed RDS (PostgreSQL) and MSK (Kafka)

---

## 2. Architecture Diagram

```
                         +-----------------+
                         |   Client /      |
                         |   Postman       |
                         +--------+--------+
                                  |
                                  | REST (HTTP)
                                  v
                         +--------+--------+
                         |   API Gateway   |
                         |   (port 8080)   |
                         +---+--------+----+
                             |        |
               +-------------+        +-------------+
               |                                     |
               v                                     v
      +--------+--------+                  +---------+---------+
      | account-service  |                  | transaction-service|
      |   (port 8081)    |                  |    (port 8082)     |
      +--------+---------+                  +---------+----------+
               |                                      |
               |  Kafka: account-events               |  REST call to
               |  (publish)                           |  account-service
               |                                      |  (update balance)
               v                                      |
         +-----+------+                               |  Kafka: txn-events
         |   Kafka     |                               |  (publish)
         |   Broker    | <-----------------------------+
         +-----+------+
               |
               |  Kafka: txn-events (consume)
               v
      +--------+-----------+
      | notification-service|
      |    (port 8083)      |
      +--------------------+

      Supporting Infrastructure:
      +-------------------+    +-------------------+
      |  config-server    |    |  discovery-server  |
      |  (port 8888)      |    |  (Eureka 8761)     |
      +-------------------+    +-------------------+

      Databases:
      +-------------------+    +-------------------+
      |  account_db       |    |  transaction_db    |
      |  (PostgreSQL)     |    |  (PostgreSQL)      |
      +-------------------+    +-------------------+
```

---

## 3. Service Catalog

### 3.1 config-server (Port 8888)

| Aspect | Detail |
|--------|--------|
| **What it does** | Centralized configuration management for all services |
| **Technology** | Spring Cloud Config Server |
| **Why we need it** | Change database URLs, Kafka addresses, or feature flags without rebuilding JARs. All services fetch their configuration from this server at startup. |
| **How it works** | Runs in `native` profile, serving YAML config files from `classpath:/config-repo`. Each service has its own `<service-name>.yml` file. |
| **Config files served** | `account-service.yml`, `transaction-service.yml`, `notification-service.yml`, `api-gateway.yml`, `discovery-server.yml` |

### 3.2 discovery-server (Port 8761)

| Aspect | Detail |
|--------|--------|
| **What it does** | Service registry and discovery |
| **Technology** | Netflix Eureka Server |
| **Why we need it** | Services register themselves here so other services can find them by name (e.g., `account-service`) instead of hardcoding IP addresses. This is critical in dynamic environments like Kubernetes where pod IPs change. |
| **Dashboard** | http://localhost:8761 -- shows all registered services |
| **How it works** | Each service has `spring-cloud-starter-netflix-eureka-client` and registers on startup. The API Gateway and inter-service calls use service names resolved through Eureka. |

### 3.3 api-gateway (Port 8080)

| Aspect | Detail |
|--------|--------|
| **What it does** | Single entry point for all external HTTP requests |
| **Technology** | Spring Cloud Gateway |
| **Why we need it** | Clients only need to know one URL. The gateway routes requests to the correct internal service. It can also handle cross-cutting concerns like authentication, rate limiting, and CORS. |
| **Routes** | `/api/accounts/**` routes to `account-service`, `/api/transactions/**` routes to `transaction-service` |
| **Load balancing** | Uses `lb://` prefix for client-side load balancing via Eureka |

### 3.4 account-service (Port 8081)

| Aspect | Detail |
|--------|--------|
| **What it does** | Core banking service for account lifecycle management |
| **Technology** | Spring Boot + Spring Data JPA + PostgreSQL + Spring Kafka |
| **Database** | `account_db` (PostgreSQL) |
| **Why we need it** | Every banking system starts with accounts. This service manages creation, retrieval, and balance updates. |
| **Kafka role** | **Producer** -- publishes `AccountEvent` to `account-events` topic on account creation and balance changes |
| **Key entities** | `Account` (with `accountNumber`, `accountHolderName`, `accountType`, `balance`, `status`) |

**REST Endpoints:**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/accounts` | Create a new bank account |
| GET | `/api/accounts` | List all accounts |
| GET | `/api/accounts/{id}` | Get account by database ID |
| GET | `/api/accounts/number/{accountNumber}` | Get account by account number |
| PUT | `/api/accounts/number/{accountNumber}/balance?amount=` | Update balance (used internally by transaction-service) |

### 3.5 transaction-service (Port 8082)

| Aspect | Detail |
|--------|--------|
| **What it does** | Processes all money movements -- deposits, withdrawals, and transfers |
| **Technology** | Spring Boot + Spring Data JPA + PostgreSQL + Spring Kafka + RestTemplate |
| **Database** | `transaction_db` (PostgreSQL) |
| **Why we need it** | Money movement is the core banking use case. Separating it from account-service allows independent scaling during peak transaction hours. |
| **Kafka role** | **Producer** -- publishes `TransactionEvent` to `txn-events` topic after each successful transaction |
| **Inter-service communication** | Calls `account-service` via `@LoadBalanced RestTemplate` to update balances (resolved through Eureka) |

**REST Endpoints:**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/transactions` | Process a transaction (deposit/withdraw/transfer) |
| GET | `/api/transactions/account/{accountNumber}` | Get transaction history for an account |
| GET | `/api/transactions/{transactionId}` | Get a specific transaction by ID |

**Transaction types:**

| Type | What happens |
|------|-------------|
| `DEPOSIT` | Adds `amount` to the account balance |
| `WITHDRAWAL` | Subtracts `amount` from the account balance |
| `TRANSFER` | Subtracts from source account, adds to target account. Requires `targetAccountNumber`. |

### 3.6 notification-service (Port 8083)

| Aspect | Detail |
|--------|--------|
| **What it does** | Listens for transaction events and sends notifications |
| **Technology** | Spring Boot + Spring Kafka |
| **Database** | None -- stateless service |
| **Why we need it** | Demonstrates async event-driven architecture. In production, this would send emails, SMS, or push notifications. Currently logs to console. |
| **Kafka role** | **Consumer** -- listens to `txn-events` topic with consumer group `notification-group` |

---

## 4. Technology Stack -- What and Why

### 4.1 Java 17 + Spring Boot 3.2.5

| Why | Detail |
|-----|--------|
| **Industry standard** | Java is the dominant language in enterprise banking systems |
| **Spring ecosystem** | Spring Boot auto-configures everything; Spring Cloud adds microservice patterns (config, discovery, gateway) |
| **LTS** | Java 17 is a Long-Term Support release, ideal for production |
| **Version choice** | Spring Boot 3.2.5 with Spring Cloud 2023.0.2 for the latest stable features |

### 4.2 PostgreSQL 16

| Why | Detail |
|-----|--------|
| **ACID compliance** | Critical for financial transactions -- data integrity is non-negotiable |
| **Database-per-service** | Each service owns its own database. This ensures services are truly independent and prevents cross-service schema coupling. |
| **AWS compatibility** | Amazon RDS supports PostgreSQL natively, making local-to-cloud migration seamless |
| **Why not MySQL?** | PostgreSQL has better JSON support, richer data types, and stronger MVCC implementation |

### 4.3 Apache Kafka (Confluent 7.6.0)

| Why | Detail |
|-----|--------|
| **Asynchronous communication** | Services don't block waiting for each other. account-service publishes events and moves on. |
| **Event sourcing** | Every account change and transaction is captured as an event, creating an audit trail |
| **Decoupling** | notification-service doesn't know about transaction-service. It only knows about the `txn-events` topic. |
| **Reliability** | Kafka persists messages. If notification-service is down, events wait in the topic and are processed when it comes back. |
| **Why not RabbitMQ?** | Kafka handles much higher throughput, supports replay (re-reading old messages), and is the industry standard for financial event streaming |

### 4.4 Docker + Docker Compose

| Why | Detail |
|-----|--------|
| **Consistency** | "Works on my machine" is eliminated. Every developer runs the exact same environment. |
| **Docker Compose** | Defines all 10 containers (6 services + 2 databases + Kafka + Zookeeper) with dependency ordering and health checks |
| **Alpine images** | We use `eclipse-temurin:17-jre-alpine` for smallest possible image size (~150 MB vs ~400 MB for full JDK) |

### 4.5 Kubernetes

| Why | Detail |
|-----|--------|
| **Container orchestration** | Manages deployments, scaling, health checks, and restarts automatically |
| **Self-healing** | If a pod crashes, K8s restarts it. If a node dies, pods are rescheduled. |
| **Scaling** | HorizontalPodAutoscaler can scale transaction-service from 2 to 5 replicas based on CPU usage |
| **Local compatibility** | Docker Desktop includes Kubernetes, so the same manifests work locally and on AWS EKS |

### 4.6 Spring Cloud Config

| Why | Detail |
|-----|--------|
| **Externalized config** | Database URLs, Kafka brokers, and feature flags live outside the JAR |
| **Environment-specific** | Same JAR can run against local Postgres or AWS RDS just by changing config |
| **Native profile** | For simplicity, we use file-based config (`classpath:/config-repo`). In production, this could point at a Git repository. |

### 4.7 Spring Cloud Gateway

| Why | Detail |
|-----|--------|
| **Single entry point** | Clients talk to one URL (`:8080`), not multiple service ports |
| **Routing** | Declarative path-based routing (`/api/accounts/**` goes to account-service) |
| **Future-ready** | Can add rate limiting, JWT authentication, circuit breaking without changing any business service |

### 4.8 Netflix Eureka

| Why | Detail |
|-----|--------|
| **Service discovery** | Services register by name. No hardcoded IP addresses. |
| **Load balancing** | When multiple instances of account-service register, Eureka + `@LoadBalanced RestTemplate` distribute traffic |
| **Health monitoring** | Eureka dashboard shows which services are up or down |

### 4.9 Terraform (for AWS)

| Why | Detail |
|-----|--------|
| **Infrastructure as Code** | Entire AWS setup (VPC, EKS, RDS, MSK, ECR) is version-controlled and repeatable |
| **Idempotent** | Running `terraform apply` multiple times is safe -- it only changes what's different |
| **State management** | Terraform tracks what's deployed via an S3 backend, enabling team collaboration |

---

## 5. Data Flow -- End to End

Here's what happens when a user transfers money:

```
1. Client sends POST /api/transactions to API Gateway (:8080)
   Body: { accountNumber: "AVS...", type: "TRANSFER", amount: 1000, targetAccountNumber: "AVS..." }

2. API Gateway routes to transaction-service (:8082)

3. transaction-service:
   a. Calls account-service (via Eureka) to DEDUCT from source account
      PUT /api/accounts/number/AVS.../balance?amount=-1000
   b. Calls account-service to ADD to target account
      PUT /api/accounts/number/AVS.../balance?amount=1000
   c. Saves the Transaction record in transaction_db
   d. Publishes TransactionEvent to Kafka topic "txn-events"

4. account-service (during each balance update):
   a. Updates the account balance in account_db
   b. Publishes AccountEvent to Kafka topic "account-events"

5. notification-service:
   a. Consumes the TransactionEvent from "txn-events"
   b. Logs the notification (in production: sends email/SMS)
```

---

## 6. Project Structure

```
bank-microservices/
├── pom.xml                           # Maven parent POM (multi-module)
├── docker-compose.yml                # Run all services locally
├── .gitignore
│
├── config-server/                    # Spring Cloud Config Server
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/
│       ├── java/.../ConfigServerApplication.java
│       └── resources/
│           ├── application.yml       # Server config (port 8888, native profile)
│           └── config-repo/          # Config files served TO other services
│               ├── account-service.yml
│               ├── transaction-service.yml
│               ├── notification-service.yml
│               ├── api-gateway.yml
│               └── discovery-server.yml
│
├── discovery-server/                 # Eureka Server
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/
│       ├── java/.../DiscoveryServerApplication.java
│       └── resources/application.yml
│
├── api-gateway/                      # Spring Cloud Gateway
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/
│       ├── java/.../ApiGatewayApplication.java
│       └── resources/application.yml
│
├── account-service/                  # Account management
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/.../account/
│       ├── AccountServiceApplication.java
│       ├── model/          Account.java, AccountType.java, AccountStatus.java
│       ├── dto/            AccountRequest.java, AccountResponse.java
│       ├── repository/     AccountRepository.java
│       ├── service/        AccountService.java
│       ├── controller/     AccountController.java
│       └── event/          AccountEvent.java
│
├── transaction-service/              # Transaction processing
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/.../transaction/
│       ├── TransactionServiceApplication.java
│       ├── model/          Transaction.java, TransactionType.java, TransactionStatus.java
│       ├── dto/            TransactionRequest.java, TransactionResponse.java
│       ├── repository/     TransactionRepository.java
│       ├── service/        TransactionService.java, TransactionConfig.java
│       ├── controller/     TransactionController.java
│       └── event/          TransactionEvent.java
│
├── notification-service/             # Event-driven notifications
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/.../notification/
│       ├── NotificationServiceApplication.java
│       ├── event/          TransactionEvent.java
│       └── service/        NotificationConsumer.java
│
├── k8s/
│   ├── local/                        # Docker Desktop K8s manifests
│   │   ├── 00-namespace.yml          # avs-bank namespace
│   │   ├── 01-secrets.yml            # DB credentials
│   │   ├── 02-configmap.yml          # Service URLs
│   │   ├── 10-account-db.yml         # PostgreSQL + PVC + Service
│   │   ├── 11-transaction-db.yml     # PostgreSQL + PVC + Service
│   │   ├── 12-zookeeper.yml          # Zookeeper deployment + Service
│   │   ├── 13-kafka.yml              # Kafka deployment + Service
│   │   ├── 20-config-server.yml      # Config server deployment + Service
│   │   ├── 21-discovery-server.yml   # Eureka deployment + Service
│   │   ├── 30-account-service.yml    # Account service deployment + Service
│   │   ├── 31-transaction-service.yml
│   │   ├── 32-notification-service.yml
│   │   ├── 33-api-gateway.yml        # Gateway + LoadBalancer Service
│   │   ├── deploy.sh                 # One-command deploy script
│   │   └── teardown.sh               # One-command cleanup
│   │
│   └── aws/                          # AWS EKS manifests
│       ├── 00-namespace.yml
│       ├── 01-secrets.yml
│       ├── 02-configmap.yml          # RDS + MSK endpoints (fill from Terraform)
│       ├── 20-config-server.yml      # ECR image, higher resources
│       ├── 21-discovery-server.yml   # 2 replicas
│       ├── 30-account-service.yml    # 2 replicas + HPA
│       ├── 31-transaction-service.yml
│       ├── 32-notification-service.yml
│       ├── 33-api-gateway.yml        # LoadBalancer + HPA
│       └── deploy.sh
│
└── infra/
    └── terraform/                    # AWS infrastructure
        ├── main.tf                   # Provider, backend, locals
        ├── variables.tf              # Input variables
        ├── vpc.tf                    # VPC, subnets, NAT, routing
        ├── eks.tf                    # EKS cluster + node group
        ├── rds.tf                    # 2x PostgreSQL RDS instances
        ├── msk.tf                    # Managed Kafka cluster
        ├── ecr.tf                    # 6 container registries
        ├── outputs.tf                # Cluster endpoints, DB URLs, etc.
        └── terraform.tfvars.example  # Example variable values
```

---

## 7. Configuration Management

Configuration flows in this order:

```
config-repo/*.yml  -->  config-server (:8888)  -->  each service at startup
                                                     (overridable by env vars)
```

Each service has two layers of config:

1. **Local `application.yml`** -- contains service name, port, and config-server URL
2. **Config-repo YAML** -- contains database URLs, Kafka settings, Eureka endpoints (served by config-server)

In Docker/K8s, environment variables override config-repo values. For example, `SPRING_DATASOURCE_URL` in the Docker Compose or K8s manifest overrides the config-repo database URL.

---

## 8. Kafka Topics and Events

### Topics

| Topic | Producer | Consumer | Purpose |
|-------|----------|----------|---------|
| `account-events` | account-service | _(not consumed in current version)_ | Audit trail for account changes |
| `txn-events` | transaction-service | notification-service | Trigger notifications after transactions |

### Event schemas

**AccountEvent** (published to `account-events`):

```json
{
  "accountNumber": "AVS1A2B3C4D5E",
  "accountHolderName": "Lal Kumar",
  "accountType": "SAVINGS",
  "eventType": "CREATED",
  "balance": 10000.00,
  "timestamp": "2026-04-01T14:30:00"
}
```

`eventType` values: `CREATED`, `BALANCE_UPDATED`

**TransactionEvent** (published to `txn-events`):

```json
{
  "transactionId": "a1b2c3d4-e5f6-...",
  "accountNumber": "AVS1A2B3C4D5E",
  "type": "TRANSFER",
  "amount": 1000.00,
  "targetAccountNumber": "AVS9X8Y7Z6W5V",
  "status": "COMPLETED",
  "timestamp": "2026-04-01T14:35:00"
}
```

---

## 9. Database Schema

### account_db -- `accounts` table

| Column | Type | Constraints |
|--------|------|------------|
| id | BIGINT | Primary key, auto-increment |
| account_number | VARCHAR(20) | Unique, not null |
| account_holder_name | VARCHAR | Not null |
| account_type | VARCHAR | SAVINGS / CURRENT / FIXED_DEPOSIT |
| balance | DECIMAL(19,2) | Not null |
| status | VARCHAR | ACTIVE / INACTIVE / CLOSED |
| created_at | TIMESTAMP | Not null, set on insert |
| updated_at | TIMESTAMP | Updated on every change |

### transaction_db -- `transactions` table

| Column | Type | Constraints |
|--------|------|------------|
| id | BIGINT | Primary key, auto-increment |
| transaction_id | VARCHAR | Unique, not null (UUID) |
| account_number | VARCHAR | Not null |
| type | VARCHAR | DEPOSIT / WITHDRAWAL / TRANSFER |
| amount | DECIMAL(19,2) | Not null |
| target_account_number | VARCHAR | Nullable (only for transfers) |
| description | VARCHAR | Nullable |
| status | VARCHAR | COMPLETED / FAILED / PENDING |
| created_at | TIMESTAMP | Not null, set on insert |

Tables are auto-created by JPA (`ddl-auto: update`).

---

## 10. REST API Reference

### Account Service

**Create Account**
```
POST /api/accounts
Content-Type: application/json

{
  "accountHolderName": "string (required)",
  "accountType": "SAVINGS | CURRENT | FIXED_DEPOSIT (required)",
  "initialDeposit": 0.00 (optional, defaults to 0)
}

Response: 201 Created + AccountResponse
```

**List All Accounts**
```
GET /api/accounts
Response: 200 OK + AccountResponse[]
```

**Get Account by ID**
```
GET /api/accounts/{id}
Response: 200 OK + AccountResponse
```

**Get Account by Number**
```
GET /api/accounts/number/{accountNumber}
Response: 200 OK + AccountResponse
```

**Update Balance (internal)**
```
PUT /api/accounts/number/{accountNumber}/balance?amount={amount}
Response: 200 OK + AccountResponse
```

### Transaction Service

**Process Transaction**
```
POST /api/transactions
Content-Type: application/json

{
  "accountNumber": "string (required)",
  "type": "DEPOSIT | WITHDRAWAL | TRANSFER (required)",
  "amount": 0.01 (required, must be > 0),
  "targetAccountNumber": "string (required for TRANSFER)",
  "description": "string (optional)"
}

Response: 201 Created + TransactionResponse
```

**Get Transactions by Account**
```
GET /api/transactions/account/{accountNumber}
Response: 200 OK + TransactionResponse[] (ordered by date, newest first)
```

**Get Transaction by ID**
```
GET /api/transactions/{transactionId}
Response: 200 OK + TransactionResponse
```

---

## 11. Docker and Container Strategy

Every service uses the same Dockerfile pattern:

```dockerfile
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY target/*.jar app.jar
EXPOSE <port>
ENTRYPOINT ["java", "-jar", "app.jar"]
```

| Choice | Reason |
|--------|--------|
| `eclipse-temurin` | Official Eclipse Adoptium JDK -- production-grade, free, well-maintained |
| `17-jre-alpine` | JRE only (not full JDK) on Alpine Linux for smallest image size |
| `target/*.jar` | Spring Boot fat JAR with embedded Tomcat/Netty |

The Docker Compose file orchestrates 10 containers with:
- **Health checks** on all infrastructure containers
- **Dependency ordering** (`depends_on` with `condition: service_healthy`)
- **Named volumes** for persistent database storage
- **Bridge network** for internal DNS resolution

---

## 12. Kubernetes Architecture

### Local (Docker Desktop)

K8s manifests are numbered for deployment order:

| Range | Layer | Resources |
|-------|-------|-----------|
| 00-02 | Foundation | Namespace, Secrets, ConfigMap |
| 10-13 | Infrastructure | PostgreSQL (x2), Zookeeper, Kafka |
| 20-21 | Platform | Config Server, Discovery Server |
| 30-33 | Application | Account, Transaction, Notification, API Gateway |

Key K8s patterns used:
- **PersistentVolumeClaims** for database storage
- **ClusterIP Services** for internal communication
- **LoadBalancer Service** for API Gateway (external access)
- **Readiness/Liveness probes** on all pods
- **Resource requests and limits** on every container
- **ConfigMap and Secrets** for externalized configuration

### AWS (EKS)

Same service manifests but without database/kafka deployments (those are managed by AWS). Additions:
- **HorizontalPodAutoscaler** on account-service, transaction-service, and api-gateway (scale to 5 replicas at 70% CPU)
- **2 replicas** by default for all services
- **Higher resource limits** for production workloads
- **ECR image references** instead of local images

---

## 13. AWS Production Architecture

```
┌──────────────────────────────────────────────────┐
│                    AWS VPC                        │
│                  10.0.0.0/16                      │
│                                                   │
│  ┌─────────────────┐    ┌─────────────────┐      │
│  │  Public Subnet   │    │  Public Subnet   │      │
│  │  (AZ-a)          │    │  (AZ-b)          │      │
│  │  NAT Gateway     │    │                   │      │
│  │  Internet GW     │    │                   │      │
│  └────────┬─────────┘    └───────┬───────────┘      │
│           │                       │                  │
│  ┌────────┴─────────┐    ┌───────┴───────────┐      │
│  │  Private Subnet   │    │  Private Subnet   │      │
│  │  (AZ-a)           │    │  (AZ-b)           │      │
│  │                    │    │                    │      │
│  │  EKS Worker Nodes │    │  EKS Worker Nodes │      │
│  │  RDS (account_db) │    │  RDS (txn_db)     │      │
│  │  MSK Broker 1     │    │  MSK Broker 2     │      │
│  └────────────────────┘    └────────────────────┘      │
│                                                   │
│  ECR: 6 image repositories                        │
│  S3: Terraform state                              │
└──────────────────────────────────────────────────┘
```

**Terraform resources:**

| Resource | Purpose | Spec |
|----------|---------|------|
| VPC + 4 Subnets | Network isolation | 2 public + 2 private across 2 AZs |
| NAT Gateway | Internet for private subnets | Single NAT in public subnet |
| EKS Cluster | Kubernetes control plane | Version 1.29 |
| EKS Node Group | Worker nodes | t3.medium, 1-4 nodes auto-scaling |
| RDS (x2) | PostgreSQL databases | db.t3.micro, encrypted, 7-day backup |
| MSK | Managed Kafka | 2 brokers, kafka.t3.small, 20 GB |
| ECR (x6) | Docker image registry | Image scanning on push, keep last 10 |

---

## 14. Design Decisions

### Why database-per-service?

Each service owns its schema. account-service cannot directly query transaction_db. This prevents tight coupling and allows independent schema evolution. The tradeoff is eventual consistency (data is synchronized through Kafka events, not shared tables).

### Why REST for synchronous calls and Kafka for async?

- transaction-service needs account balance updated **before** completing the transaction (synchronous REST call)
- notification-service doesn't need to respond to the transaction (asynchronous Kafka event)

This mixed approach gives us strong consistency where needed and loose coupling where possible.

### Why Eureka when we have Kubernetes?

Eureka provides application-level service discovery that works both inside and outside Kubernetes. In Docker Compose, there's no K8s DNS -- Eureka fills that gap. In production, you could replace Eureka with K8s-native service discovery, but keeping it makes the app portable across environments.

### Why config-server with native profile?

A Git-backed config server is ideal for production (versioned config with change audit). For this project, we use the `native` profile (classpath files) for simplicity. Switching to Git-backed requires only changing `spring.profiles.active` from `native` to `git` and pointing to a repository URL.

### Why not Spring Boot 3.3 or 3.4?

Spring Boot 3.2.5 with Spring Cloud 2023.0.2 is the most stable, widely-tested combination at the time of building. Upgrading is straightforward by changing the versions in the parent `pom.xml`.
