#!/bin/bash
set -e

AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
EKS_CLUSTER="${EKS_CLUSTER:-avs-bank-prod-eks}"

SERVICES=("config-server" "discovery-server" "account-service" "transaction-service" "notification-service" "api-gateway")

echo "=== AVS Bank - AWS EKS Deployment ==="
echo "Region:  ${AWS_REGION}"
echo "Account: ${AWS_ACCOUNT_ID}"
echo "Cluster: ${EKS_CLUSTER}"

echo "[1/5] Building Maven projects..."
cd "$(dirname "$0")/../.."
mvn clean package -DskipTests -q

echo "[2/5] Authenticating with ECR..."
aws ecr get-login-password --region "${AWS_REGION}" | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

echo "[3/5] Building and pushing Docker images..."
for svc in "${SERVICES[@]}"; do
  echo "  Building ${svc}..."
  docker build -t "${ECR_REGISTRY}/avs-bank/${svc}:latest" "./${svc}"
  docker push "${ECR_REGISTRY}/avs-bank/${svc}:latest"
done

echo "[4/5] Configuring kubectl for EKS..."
aws eks update-kubeconfig --name "${EKS_CLUSTER}" --region "${AWS_REGION}"

echo "[5/5] Applying Kubernetes manifests..."
for manifest in k8s/aws/*.yml; do
  sed -i "s|AWS_ACCOUNT_ID|${AWS_ACCOUNT_ID}|g; s|REGION|${AWS_REGION}|g" "${manifest}"
done

kubectl apply -f k8s/aws/00-namespace.yml
kubectl apply -f k8s/aws/01-secrets.yml
kubectl apply -f k8s/aws/02-configmap.yml
kubectl apply -f k8s/aws/20-config-server.yml

echo "Waiting for config-server..."
kubectl -n avs-bank wait --for=condition=ready pod -l app=config-server --timeout=300s

kubectl apply -f k8s/aws/21-discovery-server.yml
echo "Waiting for discovery-server..."
kubectl -n avs-bank wait --for=condition=ready pod -l app=discovery-server --timeout=300s

kubectl apply -f k8s/aws/30-account-service.yml
kubectl apply -f k8s/aws/31-transaction-service.yml
kubectl apply -f k8s/aws/32-notification-service.yml
kubectl apply -f k8s/aws/33-api-gateway.yml

echo ""
echo "=== Deployment complete! ==="
echo "Check status:  kubectl get pods -n avs-bank"
echo "Get gateway:   kubectl get svc api-gateway -n avs-bank"
