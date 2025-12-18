#!/bin/bash

# Application-Only Deployment Script
# Assumes AWS infrastructure is already set up manually

set -e

echo "🚀 Deploying E-commerce Microservices Application"

# Variables (UPDATE THESE)
ACCOUNT_ID="YOUR_ACCOUNT_ID"
REGION="us-east-1"
CLUSTER_NAME="ecommerce-cluster"

echo "📋 Using Account: $ACCOUNT_ID, Region: $REGION, Cluster: $CLUSTER_NAME"

# Configure kubectl
echo "⚙️ Configuring kubectl..."
aws eks update-kubeconfig --region $REGION --name $CLUSTER_NAME

# Build and push Docker images to ECR
echo "📦 Building and pushing Docker images..."

# Login to ECR
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com

# Build and push each service
services=("frontend" "auth-service" "order-service" "payment-service" "notification-service")

for service in "${services[@]}"; do
    echo "Building $service..."
    docker build -t $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/ecommerce/$service:latest ./$service
    docker push $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/ecommerce/$service:latest
done

# Update deployment files with ECR image URLs
echo "🔧 Updating deployment files..."
for service in "${services[@]}"; do
    if [ -f "k8s/$service-deployment.yaml" ]; then
        sed -i "s|image: ecommerce/$service:latest|image: $ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/ecommerce/$service:latest|g" k8s/$service-deployment.yaml
    fi
done

# Deploy to Kubernetes
echo "☸️ Deploying to Kubernetes..."

# Create namespace
kubectl apply -f k8s/namespace.yaml

# Apply configmap (update k8s/configmap.yaml with your SQS URL first)
kubectl apply -f k8s/configmap.yaml

# Apply secrets
kubectl apply -f k8s/secret.yaml

# Deploy services
kubectl apply -f k8s/auth-service-deployment.yaml
kubectl apply -f k8s/order-service-deployment.yaml
kubectl apply -f k8s/payment-service-deployment.yaml
kubectl apply -f k8s/notification-service-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml

# Deploy ingress
kubectl apply -f k8s/ingress.yaml

echo "⏳ Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=auth-service -n ecommerce --timeout=300s
kubectl wait --for=condition=ready pod -l app=order-service -n ecommerce --timeout=300s

echo "✅ Deployment completed!"
echo ""
echo "📊 Checking status..."
kubectl get pods -n ecommerce
echo ""
kubectl get svc -n ecommerce
echo ""
echo "🌐 Get external URL:"
echo "kubectl get svc -n ingress-nginx ingress-nginx-controller -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'"