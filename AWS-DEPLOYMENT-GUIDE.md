# AWS EKS Deployment Guide - Step by Step

## Prerequisites Setup

### 1. Install Required Tools
```bash
# AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

# kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# eksctl
curl --silent --location "https://github.com/weaveworks/eksctl/releases/latest/download/eksctl_$(uname -s)_amd64.tar.gz" | tar xz -C /tmp
sudo mv /tmp/eksctl /usr/local/bin
```

### 2. Configure AWS Credentials
```bash
aws configure
# Enter: Access Key, Secret Key, Region (us-east-1), Output format (json)
```

## Infrastructure Setup (Manual)

### Step 1: Create EKS Cluster
```bash
# Create EKS cluster (takes 15-20 minutes)
eksctl create cluster \
  --name ecommerce-cluster \
  --region us-east-1 \
  --nodegroup-name ecommerce-nodes \
  --node-type t3.medium \
  --nodes 2 \
  --nodes-min 1 \
  --nodes-max 5 \
  --managed
```

### Step 2: Create DynamoDB Tables
```bash
# Users table
aws dynamodb create-table \
  --table-name users \
  --attribute-definitions AttributeName=email,AttributeType=S \
  --key-schema AttributeName=email,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1

# Orders table
aws dynamodb create-table \
  --table-name orders \
  --attribute-definitions AttributeName=id,AttributeType=S \
  --key-schema AttributeName=id,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1
```

### Step 3: Create SQS Queue
```bash
# Create SQS queue for events
aws sqs create-queue \
  --queue-name ecommerce-events \
  --region us-east-1

# Get queue URL (save this)
aws sqs get-queue-url --queue-name ecommerce-events --region us-east-1
```

## Application Deployment

### Step 1: Build and Push Docker Images

#### Option A: Use ECR (Recommended)
```bash
# Create ECR repositories
aws ecr create-repository --repository-name ecommerce/frontend --region us-east-1
aws ecr create-repository --repository-name ecommerce/auth-service --region us-east-1
aws ecr create-repository --repository-name ecommerce/order-service --region us-east-1
aws ecr create-repository --repository-name ecommerce/payment-service --region us-east-1
aws ecr create-repository --repository-name ecommerce/notification-service --region us-east-1

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build and push images
docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/frontend:latest ./frontend
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/frontend:latest

docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/auth-service:latest ./auth-service
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/auth-service:latest

docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/order-service:latest ./order-service
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/order-service:latest

docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/payment-service:latest ./payment-service
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/payment-service:latest

docker build -t ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/notification-service:latest ./notification-service
docker push ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/notification-service:latest
```

### Step 2: Update Kubernetes Manifests
Update image references in deployment files to use ECR URLs:
```yaml
# In each deployment file, change:
image: ecommerce/frontend:latest
# To:
image: ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce/frontend:latest
```

### Step 3: Configure kubectl
```bash
# Update kubeconfig
aws eks update-kubeconfig --region us-east-1 --name ecommerce-cluster

# Verify connection
kubectl get nodes
```

### Step 4: Install NGINX Ingress Controller
```bash
# Install NGINX Ingress
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.1/deploy/static/provider/aws/deploy.yaml

# Wait for load balancer
kubectl get svc -n ingress-nginx
```

### Step 5: Update Configuration
```bash
# Update configmap with actual SQS URL
kubectl create configmap app-config \
  --from-literal=AWS_REGION=us-east-1 \
  --from-literal=USERS_TABLE=users \
  --from-literal=ORDERS_TABLE=orders \
  --from-literal=SQS_QUEUE_URL=https://sqs.us-east-1.amazonaws.com/ACCOUNT_ID/ecommerce-events \
  --from-literal=ORDER_SERVICE_URL=http://order-service:3002 \
  -n ecommerce

# Create service account with IAM role
kubectl apply -f - << EOF
apiVersion: v1
kind: ServiceAccount
metadata:
  name: aws-service-account
  namespace: ecommerce
  annotations:
    eks.amazonaws.com/role-arn: arn:aws:iam::ACCOUNT_ID:role/eks-service-account-role
EOF
```

### Step 6: Deploy Application
```bash
# Create namespace
kubectl apply -f k8s/namespace.yaml

# Deploy all services
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/auth-service-deployment.yaml
kubectl apply -f k8s/order-service-deployment.yaml
kubectl apply -f k8s/payment-service-deployment.yaml
kubectl apply -f k8s/notification-service-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/ingress.yaml
```

## Verification & Testing

### Check Deployment Status
```bash
# Check pods
kubectl get pods -n ecommerce

# Check services
kubectl get svc -n ecommerce

# Check ingress
kubectl get ingress -n ecommerce

# Get load balancer URL
kubectl get svc -n ingress-nginx
```

### Test Application
```bash
# Get external IP
EXTERNAL_IP=$(kubectl get svc -n ingress-nginx ingress-nginx-controller -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')

# Test endpoints
curl http://$EXTERNAL_IP/auth/health
curl http://$EXTERNAL_IP/orders/health
```

## Infrastructure Understanding

### What Gets Created:

1. **EKS Cluster**
   - Master nodes (managed by AWS)
   - Worker nodes (EC2 instances)
   - Default VPC networking
   - Security groups

2. **DynamoDB Tables**
   - `users` table (email as primary key)
   - `orders` table (id as primary key)
   - Pay-per-request billing

3. **SQS Queue**
   - `ecommerce-events` queue
   - For async communication between services

4. **Load Balancer**
   - Application Load Balancer (created by NGINX Ingress)
   - Routes traffic to services

### Cost Considerations:
- EKS cluster: ~$73/month
- Worker nodes: ~$30/month per t3.medium
- Load balancer: ~$20/month
- DynamoDB: Pay per request
- SQS: Pay per message

### Monitoring:
```bash
# View logs
kubectl logs -f deployment/order-service -n ecommerce

# Check HPA status
kubectl get hpa -n ecommerce

# View events
kubectl get events -n ecommerce --sort-by='.lastTimestamp'
```

This gives you a complete understanding of the AWS infrastructure and deployment process for the microservices application.