# AWS Credentials Setup Guide

## Where to Add AWS Credentials

### 1. Kubernetes Secret (k8s/secret.yaml)

**Update the secret.yaml file with your AWS credentials:**

```bash
# Encode your AWS credentials to base64
echo -n "YOUR_AWS_ACCESS_KEY_ID" | base64
echo -n "YOUR_AWS_SECRET_ACCESS_KEY" | base64
```

**Then update k8s/secret.yaml:**
```yaml
data:
  JWT_SECRET: eW91ci1zZWNyZXQta2V5
  AWS_ACCESS_KEY_ID: <your-base64-encoded-access-key>
  AWS_SECRET_ACCESS_KEY: <your-base64-encoded-secret-key>
```

### 2. ConfigMap (k8s/configmap.yaml)

**Update SQS Queue URL with your actual queue URL:**
```yaml
data:
  SQS_QUEUE_URL: "https://sqs.us-east-1.amazonaws.com/YOUR_ACCOUNT_ID/YOUR_QUEUE_NAME"
```

## Quick Setup Commands

### Manual Setup Required

**You need to provide:**
1. AWS Access Key ID and Secret Key (base64 encoded)
2. SQS Queue URL (after you create your queue)
3. DynamoDB table names (if different from defaults)

### Encode Credentials
```bash
# Replace with your actual credentials
echo -n "AKIAIOSFODNN7EXAMPLE" | base64
echo -n "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" | base64
```

### Update Files
1. **k8s/secret.yaml** - Add base64 encoded AWS credentials
2. **k8s/configmap.yaml** - Add your SQS queue URL with account ID

## Alternative: Use IAM Roles (Recommended for Production)

Instead of hardcoding credentials, use IAM roles with service accounts:

```bash
# Create IAM role with trust policy for EKS
# Attach policies for DynamoDB and SQS access
# Annotate service account with role ARN
```

See AWS-DEPLOYMENT-GUIDE.md for detailed IAM role setup.

## Environment Variables Used by Services

| Service | Uses |
|---------|------|
| auth-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, USERS_TABLE |
| order-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, ORDERS_TABLE, SQS_QUEUE_URL |
| payment-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, SQS_QUEUE_URL |
| notification-service | AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, SQS_QUEUE_URL |

## Local Development (Docker Compose)

For local development, credentials are set in docker-compose.yml:
```yaml
environment:
  - AWS_ACCESS_KEY_ID=test
  - AWS_SECRET_ACCESS_KEY=test
  - AWS_ENDPOINT_URL=http://dynamodb-local:8000
```