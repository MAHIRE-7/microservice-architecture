# Manual Configuration Guide

## What You Need to Provide

### 1. AWS Credentials
Update `k8s/secret.yaml`:
```yaml
data:
  AWS_ACCESS_KEY_ID: <your-base64-encoded-access-key>
  AWS_SECRET_ACCESS_KEY: <your-base64-encoded-secret-key>
```

### 2. SQS Queue URL
Update `k8s/configmap.yaml`:
```yaml
data:
  SQS_QUEUE_URL: "https://sqs.us-east-1.amazonaws.com/123456789012/your-queue-name"
```

### 3. ECR Repository URLs
Update `deploy-app-only.sh`:
```bash
ACCOUNT_ID="123456789012"  # Your AWS account ID
```

## Environment Variables Used

| Service | Required Variables |
|---------|-------------------|
| auth-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, USERS_TABLE |
| order-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, ORDERS_TABLE, SQS_QUEUE_URL |
| payment-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, SQS_QUEUE_URL |
| notification-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, SQS_QUEUE_URL |

## Deployment Steps

1. **Create your AWS resources** (EKS, DynamoDB, SQS, ECR)
2. **Update configuration files** with your actual values
3. **Run deployment script**: `./deploy-app-only.sh`

No automatic fetching - you control all endpoints and credentials.