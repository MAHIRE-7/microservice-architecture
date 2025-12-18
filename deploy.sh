i dont wana#!/bin/bash

# E-commerce Microservices Deployment Script

set -e

echo "🚀 Starting E-commerce Microservices Deployment"

# Build Docker images
echo "📦 Building Docker images..."
docker build -t ecommerce/frontend:latest ./frontend
docker build -t ecommerce/auth-service:latest ./auth-service
docker build -t ecommerce/order-service:latest ./order-service
docker build -t ecommerce/payment-service:latest ./payment-service
docker build -t ecommerce/notification-service:latest ./notification-service

# Deploy to Kubernetes
echo "☸️ Deploying to Kubernetes..."
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml

# Deploy services
kubectl apply -f k8s/auth-service-deployment.yaml
kubectl apply -f k8s/order-service-deployment.yaml
kubectl apply -f k8s/payment-service-deployment.yaml
kubectl apply -f k8s/notification-service-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml

# Deploy ingress
kubectl apply -f k8s/ingress.yaml

echo "✅ Deployment completed!"
echo "🌐 Access the application at: http://ecommerce.local"
echo "📊 Check pod status: kubectl get pods -n ecommerce"