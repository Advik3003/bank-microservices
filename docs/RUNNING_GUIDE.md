# AVS Bank -- Running Guide

This document explains **every way** to run the AVS Bank microservices application and how to test it end-to-end.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Option A -- Run Locally with Docker Compose](#2-option-a--run-locally-with-docker-compose)
3. [Option B -- Run Locally with Kubernetes (Docker Desktop)](#3-option-b--run-locally-with-kubernetes-docker-desktop)
4. [Option C -- Run with LocalStack (AWS Simulation)](#4-option-c--run-with-localstack-aws-simulation)
5. [Option D -- Production on AWS (EKS + RDS + MSK)](#5-option-d--production-on-aws-eks--rds--msk)
6. [Testing with Postman](#6-testing-with-postman)
7. [Testing with cURL](#7-testing-with-curl)
8. [Verifying Kafka Events](#8-verifying-kafka-events)
9. [Monitoring and Health Checks](#9-monitoring-and-health-checks)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Java JDK | 17+ | Compile and run Spring Boot |
| Apache Maven | 3.9+ | Build the project |
| Docker Desktop | Latest | Container runtime + optional K8s |
| kubectl | 1.28+ | Kubernetes CLI (for Options B, C, D) |
| AWS CLI v2 | Latest | AWS deployment only (Option D) |
| Terraform | 1.5+ | AWS infrastructure provisioning (Option D) |

**Verify your setup:**

```bash
java -version          # Should show 17+
mvn -version           # Should show 3.9+
docker --version       # Should show 24+
kubectl version        # Should show 1.28+
```

---

## 2. Option A -- Run Locally with Docker Compose

This is the **simplest** way to run everything. One command brings up all 10 containers.

### Step 1: Build all JARs

```bash
cd d:\SpringBootWorkSpace\bank-microservices
mvn clean package -DskipTests
```

This produces a JAR in each module's `target/` folder.

### Step 2: Start everything

```bash
docker-compose up --build
```

Docker Compose will:
1. Pull PostgreSQL 16, Zookeeper, and Kafka images
2. Build Docker images for all 6 Spring Boot services
3. Start them in dependency order (databases first, then config-server, then discovery-server, then the rest)

### Step 3: Wait for healthy state

Watch the logs. After about 60-90 seconds, all services should be UP. You can verify:

```bash
docker-compose ps
```

All containers should show `running` (or `healthy`).

### What's running

| Container | Port | URL |
|-----------|------|-----|
| account-db (PostgreSQL) | 5432 | `jdbc:postgresql://localhost:5432/account_db` |
| transaction-db (PostgreSQL) | 5433 | `jdbc:postgresql://localhost:5433/transaction_db` |
| Zookeeper | 2181 | -- |
| Kafka | 9092 | `localhost:9092` |
| config-server | 8888 | http://localhost:8888 |
| discovery-server (Eureka) | 8761 | http://localhost:8761 |
| account-service | 8081 | http://localhost:8081/api/accounts |
| transaction-service | 8082 | http://localhost:8082/api/transactions |
| notification-service | 8083 | http://localhost:8083 |
| api-gateway | 8080 | http://localhost:8080 |

### Step 4: Stop everything

```bash
docker-compose down
```

To also remove volumes (database data):

```bash
docker-compose down -v
```

---

## 3. Option B -- Run Locally with Kubernetes (Docker Desktop)

### Step 1: Enable Kubernetes in Docker Desktop

1. Open **Docker Desktop** > **Settings** > **Kubernetes**
2. Check **Enable Kubernetes**
3. Click **Apply & Restart**
4. Wait until the Kubernetes status indicator turns green

### Step 2: Build JARs and Docker images

```bash
cd d:\SpringBootWorkSpace\bank-microservices
mvn clean package -DskipTests

docker build -t avs-bank/config-server:latest       ./config-server
docker build -t avs-bank/discovery-server:latest     ./discovery-server
docker build -t avs-bank/account-service:latest      ./account-service
docker build -t avs-bank/transaction-service:latest  ./transaction-service
docker build -t avs-bank/notification-service:latest ./notification-service
docker build -t avs-bank/api-gateway:latest          ./api-gateway
```

Since Docker Desktop shares the Docker daemon with its built-in Kubernetes, the images are immediately available to K8s without pushing to any registry.

### Step 3: Deploy to Kubernetes

Apply manifests in order (the numbers in filenames ensure correct ordering):

```bash
kubectl apply -f k8s/local/00-namespace.yml
kubectl apply -f k8s/local/01-secrets.yml
kubectl apply -f k8s/local/02-configmap.yml

# Infrastructure: databases, zookeeper, kafka
kubectl apply -f k8s/local/10-account-db.yml
kubectl apply -f k8s/local/11-transaction-db.yml
kubectl apply -f k8s/local/12-zookeeper.yml
kubectl apply -f k8s/local/13-kafka.yml

# Wait for infra to be ready
kubectl -n avs-bank wait --for=condition=ready pod -l app=account-db --timeout=120s
kubectl -n avs-bank wait --for=condition=ready pod -l app=kafka --timeout=120s

# Platform services
kubectl apply -f k8s/local/20-config-server.yml
kubectl -n avs-bank wait --for=condition=ready pod -l app=config-server --timeout=180s

kubectl apply -f k8s/local/21-discovery-server.yml
kubectl -n avs-bank wait --for=condition=ready pod -l app=discovery-server --timeout=180s

# Application services
kubectl apply -f k8s/local/30-account-service.yml
kubectl apply -f k8s/local/31-transaction-service.yml
kubectl apply -f k8s/local/32-notification-service.yml
kubectl apply -f k8s/local/33-api-gateway.yml
```

Or use the provided script:

```bash
bash k8s/local/deploy.sh
```

### Step 4: Access the services

The API Gateway is exposed as a `LoadBalancer` service. On Docker Desktop, this maps to `localhost`:

```bash
kubectl get svc -n avs-bank api-gateway
```

Access APIs at **http://localhost:8080**.

To access Eureka dashboard:

```bash
kubectl port-forward -n avs-bank svc/discovery-server 8761:8761
```

Then open http://localhost:8761.

### Step 5: Check pod status

```bash
kubectl get pods -n avs-bank
kubectl logs -n avs-bank deployment/account-service --tail=50
```

### Step 6: Tear down

```bash
kubectl delete namespace avs-bank
```

Or use the provided script:

```bash
bash k8s/local/teardown.sh
```

---

## 4. Option C -- Run with LocalStack (AWS Simulation)

[LocalStack](https://localstack.cloud/) lets you simulate AWS services (RDS, MSK, etc.) on your local machine. This is useful for testing AWS-specific configurations without incurring cloud costs.

### Step 1: Install LocalStack

```bash
pip install localstack
```

Or use Docker:

```bash
docker pull localstack/localstack
```

### Step 2: Create `docker-compose.localstack.yml`

Create this file in the project root to run alongside your services:

```yaml
version: '3.8'

services:
  localstack:
    image: localstack/localstack:latest
    container_name: localstack
    ports:
      - "4566:4566"        # LocalStack gateway
      - "4510-4559:4510-4559"
    environment:
      SERVICES: rds,kafka,ecr,eks,secretsmanager
      DEBUG: 1
      DEFAULT_REGION: us-east-1
      DOCKER_HOST: unix:///var/run/docker.sock
    volumes:
      - localstack-data:/var/lib/localstack
      - /var/run/docker.sock:/var/run/docker.sock
    networks:
      - bank-network

volumes:
  localstack-data:

networks:
  bank-network:
    driver: bridge
```

### Step 3: Create AWS resources in LocalStack

```bash
# Start LocalStack
docker-compose -f docker-compose.localstack.yml up -d

# Create RDS PostgreSQL instances
awslocal rds create-db-instance \
  --db-instance-identifier avs-account-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username postgres \
  --master-user-password postgres \
  --db-name account_db

awslocal rds create-db-instance \
  --db-instance-identifier avs-transaction-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username postgres \
  --master-user-password postgres \
  --db-name transaction_db

# Create ECR repositories
awslocal ecr create-repository --repository-name avs-bank/config-server
awslocal ecr create-repository --repository-name avs-bank/discovery-server
awslocal ecr create-repository --repository-name avs-bank/account-service
awslocal ecr create-repository --repository-name avs-bank/transaction-service
awslocal ecr create-repository --repository-name avs-bank/notification-service
awslocal ecr create-repository --repository-name avs-bank/api-gateway
```

> **Note:** `awslocal` is a wrapper that routes AWS CLI commands to `http://localhost:4566`. Install it with `pip install awscli-local`.

### Step 4: Point your services at LocalStack

Override the Spring config to use LocalStack endpoints. Set these environment variables before starting services:

```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:4510/account_db
export AWS_ENDPOINT_URL=http://localhost:4566
```

### When to use LocalStack vs. Docker Compose

| Scenario | Recommended option |
|----------|--------------------|
| Quick local development | Docker Compose (Option A) |
| Test AWS-specific features (IAM, Secrets Manager) | LocalStack (Option C) |
| Test K8s manifests locally | Docker Desktop K8s (Option B) |
| Full production deployment | AWS (Option D) |

---

## 5. Option D -- Production on AWS (EKS + RDS + MSK)

### Step 1: Provision AWS Infrastructure with Terraform

```bash
cd infra/terraform

# Create your terraform.tfvars from the example
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars -- set a strong db_password and your preferred region
```

Before running Terraform, create the S3 backend bucket:

```bash
aws s3 mb s3://avs-bank-terraform-state --region us-east-1
```

Then provision:

```bash
terraform init
terraform plan        # Review what will be created
terraform apply       # Type 'yes' to confirm
```

**What Terraform creates:**

| Resource | Service |
|----------|---------|
| VPC + Subnets | Networking (public + private across 2 AZs) |
| NAT Gateway | Internet access for private subnets |
| EKS Cluster + Node Group | Kubernetes cluster (t3.medium nodes) |
| RDS (x2) | account_db + transaction_db (PostgreSQL 16) |
| MSK Cluster | Managed Kafka (2 brokers) |
| ECR (x6) | Docker image repositories for all services |

After `terraform apply` completes, note the outputs:

```bash
terraform output
```

You will get: EKS cluster name, RDS endpoints, MSK bootstrap brokers, ECR URLs.

### Step 2: Push Docker images to ECR

```bash
# Get ECR login
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com

# Build and push each service
mvn clean package -DskipTests

for svc in config-server discovery-server account-service transaction-service notification-service api-gateway; do
  docker build -t <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/avs-bank/$svc:latest ./$svc
  docker push <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/avs-bank/$svc:latest
done
```

### Step 3: Configure K8s manifests for AWS

Edit `k8s/aws/02-configmap.yml` with the Terraform outputs:

```yaml
data:
  ACCOUNT_DB_URL: "jdbc:postgresql://<ACCOUNT_RDS_ENDPOINT>:5432/account_db"
  TRANSACTION_DB_URL: "jdbc:postgresql://<TRANSACTION_RDS_ENDPOINT>:5432/transaction_db"
  KAFKA_BOOTSTRAP_SERVERS: "<MSK_BOOTSTRAP_BROKERS>"
```

Edit `k8s/aws/01-secrets.yml` with the actual RDS password.

Replace `AWS_ACCOUNT_ID` and `REGION` placeholders in all `k8s/aws/*.yml` manifest files with your actual values.

### Step 4: Deploy to EKS

```bash
# Configure kubectl for EKS
aws eks update-kubeconfig --name avs-bank-prod-eks --region us-east-1

# Apply manifests
kubectl apply -f k8s/aws/00-namespace.yml
kubectl apply -f k8s/aws/01-secrets.yml
kubectl apply -f k8s/aws/02-configmap.yml
kubectl apply -f k8s/aws/20-config-server.yml

kubectl -n avs-bank wait --for=condition=ready pod -l app=config-server --timeout=300s

kubectl apply -f k8s/aws/21-discovery-server.yml
kubectl -n avs-bank wait --for=condition=ready pod -l app=discovery-server --timeout=300s

kubectl apply -f k8s/aws/30-account-service.yml
kubectl apply -f k8s/aws/31-transaction-service.yml
kubectl apply -f k8s/aws/32-notification-service.yml
kubectl apply -f k8s/aws/33-api-gateway.yml
```

Or use the provided script:

```bash
bash k8s/aws/deploy.sh
```

### Step 5: Get the API Gateway URL

```bash
kubectl get svc api-gateway -n avs-bank
```

The `EXTERNAL-IP` column shows the AWS Load Balancer DNS. Use that as your base URL.

### AWS production differences from local

| Aspect | Local | AWS |
|--------|-------|-----|
| Database | Postgres containers | RDS (managed, encrypted, auto-backup) |
| Kafka | Confluent containers | MSK (managed, multi-AZ) |
| Replicas | 1 per service | 2 per service + HPA auto-scaling |
| Images | Local Docker daemon | ECR (private registry) |
| Load Balancer | Docker Desktop LB | AWS Network Load Balancer |

---

## 6. Testing with Postman

### Import the collection

You can test manually or create a Postman collection with these requests. The base URL depends on how you're running:

| Environment | Base URL |
|-------------|----------|
| Docker Compose (direct) | `http://localhost:8081` (account), `http://localhost:8082` (transaction) |
| Docker Compose (via gateway) | `http://localhost:8080` |
| Kubernetes (local) | `http://localhost:8080` |
| AWS | `http://<ELB-DNS>` |

### Request 1: Create an Account

```
POST http://localhost:8080/api/accounts
Content-Type: application/json

{
  "accountHolderName": "Lal Kumar",
  "accountType": "SAVINGS",
  "initialDeposit": 10000.00
}
```

**Expected response (201 Created):**

```json
{
  "id": 1,
  "accountNumber": "AVS1A2B3C4D5E",
  "accountHolderName": "Lal Kumar",
  "accountType": "SAVINGS",
  "balance": 10000.00,
  "status": "ACTIVE",
  "createdAt": "2026-04-01T14:30:00",
  "updatedAt": "2026-04-01T14:30:00"
}
```

### Request 2: Create a Second Account (for transfers)

```
POST http://localhost:8080/api/accounts
Content-Type: application/json

{
  "accountHolderName": "Amit Sharma",
  "accountType": "CURRENT",
  "initialDeposit": 5000.00
}
```

### Request 3: List All Accounts

```
GET http://localhost:8080/api/accounts
```

### Request 4: Get Account by Number

```
GET http://localhost:8080/api/accounts/number/AVS1A2B3C4D5E
```

### Request 5: Deposit Money

```
POST http://localhost:8080/api/transactions
Content-Type: application/json

{
  "accountNumber": "AVS1A2B3C4D5E",
  "type": "DEPOSIT",
  "amount": 2500.00,
  "description": "Salary credit"
}
```

### Request 6: Withdraw Money

```
POST http://localhost:8080/api/transactions
Content-Type: application/json

{
  "accountNumber": "AVS1A2B3C4D5E",
  "type": "WITHDRAWAL",
  "amount": 500.00,
  "description": "ATM withdrawal"
}
```

### Request 7: Transfer Money Between Accounts

```
POST http://localhost:8080/api/transactions
Content-Type: application/json

{
  "accountNumber": "AVS1A2B3C4D5E",
  "type": "TRANSFER",
  "amount": 1000.00,
  "targetAccountNumber": "AVS9X8Y7Z6W5V",
  "description": "Rent payment"
}
```

### Request 8: Get Transaction History

```
GET http://localhost:8080/api/transactions/account/AVS1A2B3C4D5E
```

### Request 9: Get a Specific Transaction

```
GET http://localhost:8080/api/transactions/<transactionId>
```

### Postman Environment Setup (recommended)

Create a Postman environment with these variables:

| Variable | Local Value | AWS Value |
|----------|------------|-----------|
| `base_url` | `http://localhost:8080` | `http://<ELB-DNS>` |
| `account_number_1` | _(set after creating first account)_ | |
| `account_number_2` | _(set after creating second account)_ | |

Then use `{{base_url}}/api/accounts` in your requests.

---

## 7. Testing with cURL

If you prefer the command line:

```bash
# Create account
curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{"accountHolderName":"Lal Kumar","accountType":"SAVINGS","initialDeposit":10000}'

# List accounts
curl http://localhost:8080/api/accounts

# Deposit
curl -X POST http://localhost:8080/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"accountNumber":"AVS1A2B3C4D5E","type":"DEPOSIT","amount":2500,"description":"Salary"}'

# Withdraw
curl -X POST http://localhost:8080/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"accountNumber":"AVS1A2B3C4D5E","type":"WITHDRAWAL","amount":500,"description":"ATM"}'

# Transfer
curl -X POST http://localhost:8080/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"accountNumber":"AVS1A2B3C4D5E","type":"TRANSFER","amount":1000,"targetAccountNumber":"AVS9X8Y7Z6W5V","description":"Rent"}'

# Transaction history
curl http://localhost:8080/api/transactions/account/AVS1A2B3C4D5E
```

---

## 8. Verifying Kafka Events

### Check notification-service logs

When a transaction completes, notification-service consumes the `txn-events` Kafka topic and prints a log like:

```
========== NOTIFICATION ==========
Transaction ID : a1b2c3d4-...
Account        : AVS1A2B3C4D5E
Type           : DEPOSIT
Amount         : 2500.00
Status         : COMPLETED
Timestamp      : 2026-04-01T14:35:00
==================================
```

**Docker Compose:**

```bash
docker logs notification-service --tail=30
```

**Kubernetes:**

```bash
kubectl logs -n avs-bank deployment/notification-service --tail=30
```

### Inspect Kafka topics directly

```bash
# Docker Compose -- exec into the kafka container
docker exec -it kafka kafka-topics --list --bootstrap-server localhost:9092

# Read messages from a topic
docker exec -it kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic txn-events \
  --from-beginning
```

---

## 9. Monitoring and Health Checks

### Actuator endpoints

Every service exposes Spring Boot Actuator:

| Service | Health Check URL |
|---------|-----------------|
| config-server | http://localhost:8888/actuator/health |
| discovery-server | http://localhost:8761/actuator/health |
| account-service | http://localhost:8081/actuator/health |
| transaction-service | http://localhost:8082/actuator/health |
| notification-service | http://localhost:8083/actuator/health |
| api-gateway | http://localhost:8080/actuator/health |

### Eureka Dashboard

Open http://localhost:8761 in your browser to see all registered services.

### Config Server verification

Fetch the config that config-server is serving to account-service:

```bash
curl http://localhost:8888/account-service/default
```

---

## 10. Troubleshooting

| Problem | Solution |
|---------|----------|
| `mvn clean package` fails | Ensure Java 17+ is on PATH. Run `java -version`. |
| Config-server not starting | Check port 8888 is free. Check `application.yml` has `spring.profiles.active: native`. |
| Service can't connect to DB | In Docker Compose, the DB hostname is the service name (e.g., `account-db`), not `localhost`. |
| Eureka shows no services | Services need config-server up first. Check `SPRING_CONFIG_IMPORT` env var. |
| Kafka connection refused | In Docker Compose, services use `kafka:29092` (internal listener). From host, use `localhost:9092`. |
| K8s pods in CrashLoopBackOff | Check logs: `kubectl logs -n avs-bank <pod-name>`. Usually a config or connectivity issue. |
| Docker Compose ports conflict | Stop any local PostgreSQL/Kafka running on the same ports. |
| `imagePullPolicy: Never` error | For local K8s, images must be built locally with `docker build`. They are not pulled from a registry. |
