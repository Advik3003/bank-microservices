#!/bin/bash
# ============================================================
# LocalStack AWS Resource Initialization Script
# ============================================================
# This script creates simulated AWS resources inside LocalStack.
# Run this AFTER the LocalStack container is healthy.
#
# Usage:
#   docker exec localstack bash /etc/localstack/init-aws.sh
#   OR copy into the container and run manually.
# ============================================================

echo "=========================================="
echo "  Initializing AWS Resources in LocalStack"
echo "=========================================="

# Wait for LocalStack to be fully ready
echo "[1/6] Waiting for LocalStack to be ready..."
until curl -s http://localhost:4566/_localstack/health | grep -q '"s3": "available"'; do
  echo "  ...waiting"
  sleep 2
done
echo "  LocalStack is ready!"

# ---- S3 Bucket (Terraform state backend) ----
echo ""
echo "[2/6] Creating S3 bucket for Terraform state..."
awslocal s3 mb s3://avs-bank-terraform-state 2>/dev/null || true
awslocal s3 ls
echo "  S3 bucket created."

# ---- Secrets Manager (Database credentials) ----
echo ""
echo "[3/6] Creating Secrets Manager secrets..."

awslocal secretsmanager create-secret \
  --name avs-bank/account-db \
  --description "Account DB credentials" \
  --secret-string '{"username":"postgres","password":"postgres","host":"ls-account-db","port":"5432","dbname":"account_db"}' \
  2>/dev/null || echo "  Secret avs-bank/account-db already exists"

awslocal secretsmanager create-secret \
  --name avs-bank/transaction-db \
  --description "Transaction DB credentials" \
  --secret-string '{"username":"postgres","password":"postgres","host":"ls-transaction-db","port":"5432","dbname":"transaction_db"}' \
  2>/dev/null || echo "  Secret avs-bank/transaction-db already exists"

awslocal secretsmanager create-secret \
  --name avs-bank/kafka \
  --description "Kafka connection details" \
  --secret-string '{"bootstrap_servers":"ls-kafka:29092","security_protocol":"PLAINTEXT"}' \
  2>/dev/null || echo "  Secret avs-bank/kafka already exists"

echo "  Listing all secrets:"
awslocal secretsmanager list-secrets --query 'SecretList[].Name' --output table

# ---- ECR Repositories (Docker image registry) ----
echo ""
echo "[4/6] Creating ECR repositories..."
for service in config-server discovery-server account-service transaction-service notification-service api-gateway bank-frontend; do
  awslocal ecr create-repository --repository-name "avs-bank/${service}" 2>/dev/null || true
done
echo "  Listing ECR repositories:"
awslocal ecr describe-repositories --query 'repositories[].repositoryName' --output table

# ---- CloudWatch Log Groups ----
echo ""
echo "[5/6] Creating CloudWatch log groups..."
for service in config-server discovery-server account-service transaction-service notification-service api-gateway; do
  awslocal logs create-log-group --log-group-name "/avs-bank/${service}" 2>/dev/null || true
done
echo "  Listing log groups:"
awslocal logs describe-log-groups --query 'logGroups[].logGroupName' --output table

# ---- Summary ----
echo ""
echo "=========================================="
echo "[6/6] All AWS resources initialized!"
echo "=========================================="
echo ""
echo "Resources created:"
echo "  - S3 bucket:        avs-bank-terraform-state"
echo "  - Secrets:          avs-bank/account-db, avs-bank/transaction-db, avs-bank/kafka"
echo "  - ECR repos:        7 repositories (one per microservice)"
echo "  - CloudWatch logs:  6 log groups (one per backend service)"
echo ""
echo "You can verify with:"
echo "  awslocal s3 ls"
echo "  awslocal secretsmanager list-secrets"
echo "  awslocal ecr describe-repositories"
echo "  awslocal logs describe-log-groups"
