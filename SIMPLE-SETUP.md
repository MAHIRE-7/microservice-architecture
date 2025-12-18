# Simple AWS Setup (No Terraform)

## Prerequisites
```bash
# Install AWS CLI, kubectl, eksctl
aws configure  # Set your credentials
```

## 1. Create Infrastructure
```bash
# Create EKS cluster
eksctl create cluster --name ecommerce-cluster --region us-east-1 --nodes 2

# Create DynamoDB tables
aws dynamodb create-table --table-name users --attribute-definitions AttributeName=email,AttributeType=S --key-schema AttributeName=email,KeyType=HASH --billing-mode PAY_PER_REQUEST --region us-east-1

aws dynamodb create-table --table-name orders --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --region us-east-1

# Create SQS queue
aws sqs create-queue --queue-name ecommerce-events --region us-east-1

# Create ECR repositories
aws ecr create-repository --repository-name ecommerce/frontend --region us-east-1
aws ecr create-repository --repository-name ecommerce/auth-service --region us-east-1
aws ecr create-repository --repository-name ecommerce/order-service --region us-east-1
aws ecr create-repository --repository-name ecommerce/payment-service --region us-east-1
aws ecr create-repository --repository-name ecommerce/notification-service --region us-east-1
```

## 2. Setup Credentials
```bash
# Get your AWS credentials
echo -n "YOUR_ACCESS_KEY" | base64
echo -n "YOUR_SECRET_KEY" | base64

# Update k8s/secret.yaml with base64 encoded values
```

## 3. Install NGINX Ingress
```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.1/deploy/static/provider/aws/deploy.yaml
```

## 4. Deploy Application
```bash
# Update ACCOUNT_ID in deploy-app-only.sh
./deploy-app-only.sh
```

## 5. Access Application
```bash
# Get load balancer URL
kubectl get svc -n ingress-nginx ingress-nginx-controller
```

That's it! No Terraform needed.