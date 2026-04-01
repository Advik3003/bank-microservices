#!/bin/bash
set -e

echo "=== AVS Bank - Local Kubernetes Deployment ==="

echo "[1/4] Building Maven projects..."
cd "$(dirname "$0")/../.."
mvn clean package -DskipTests -q

echo "[2/4] Building Docker images..."
docker build -t avs-bank/config-server:latest ./config-server
docker build -t avs-bank/discovery-server:latest ./discovery-server
docker build -t avs-bank/account-service:latest ./account-service
docker build -t avs-bank/transaction-service:latest ./transaction-service
docker build -t avs-bank/notification-service:latest ./notification-service
docker build -t avs-bank/api-gateway:latest ./api-gateway

echo "[3/4] Applying Kubernetes manifests..."
kubectl apply -f k8s/local/00-namespace.yml
kubectl apply -f k8s/local/01-secrets.yml
kubectl apply -f k8s/local/02-configmap.yml
kubectl apply -f k8s/local/10-account-db.yml
kubectl apply -f k8s/local/11-transaction-db.yml
kubectl apply -f k8s/local/12-zookeeper.yml
kubectl apply -f k8s/local/13-kafka.yml

echo "Waiting for infrastructure pods..."
kubectl -n avs-bank wait --for=condition=ready pod -l app=account-db --timeout=120s
kubectl -n avs-bank wait --for=condition=ready pod -l app=transaction-db --timeout=120s
kubectl -n avs-bank wait --for=condition=ready pod -l app=zookeeper --timeout=120s
kubectl -n avs-bank wait --for=condition=ready pod -l app=kafka --timeout=120s

kubectl apply -f k8s/local/20-config-server.yml
echo "Waiting for config-server..."
kubectl -n avs-bank wait --for=condition=ready pod -l app=config-server --timeout=180s

kubectl apply -f k8s/local/21-discovery-server.yml
echo "Waiting for discovery-server..."
kubectl -n avs-bank wait --for=condition=ready pod -l app=discovery-server --timeout=180s

kubectl apply -f k8s/local/30-account-service.yml
kubectl apply -f k8s/local/31-transaction-service.yml
kubectl apply -f k8s/local/32-notification-service.yml
kubectl apply -f k8s/local/33-api-gateway.yml

echo "[4/4] Deployment complete!"
echo ""
echo "Check status:  kubectl get pods -n avs-bank"
echo "API Gateway:   http://localhost:8080"
echo "Eureka:        kubectl port-forward -n avs-bank svc/discovery-server 8761:8761"
