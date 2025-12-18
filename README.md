# E-commerce Microservices on AWS EKS

A complete microservices architecture demonstrating real-world patterns with Kubernetes, AWS services, and enterprise-grade observability.

## Architecture Overview

```
┌─────────────┐    ┌──────────────┐    ┌─────────────────┐
│   Frontend  │────│ API Gateway  │────│  Auth Service   │
│   (React)   │    │   (NGINX)    │    │   (Node.js)     │
└─────────────┘    └──────────────┘    └─────────────────┘
                           │
                   ┌───────┼───────┐
                   │       │       │
            ┌─────────┐ ┌─────────┐ ┌─────────────┐
            │ Order   │ │Payment  │ │Notification │
            │Service  │ │Service  │ │Service      │
            │(Node.js)│ │(Node.js)│ │(Node.js)    │
            └─────────┘ └─────────┘ └─────────────┘
                   │       │               │
                   └───────┼───────────────┘
                           │
                    ┌─────────────┐
                    │ Event Bus   │
                    │ (SQS)       │
                    └─────────────┘
                           │
                    ┌─────────────┐
                    │ Database    │
                    │ (DynamoDB)  │
                    └─────────────┘
```

## Services

| Service | Responsibility | Port | Tech Stack |
|---------|---------------|------|------------|
| Frontend | User Interface | 3000 | React + NGINX |
| Auth Service | Authentication | 3001 | Node.js + JWT |
| Order Service | Order Management | 3002 | Node.js + DynamoDB |
| Payment Service | Payment Processing | 3003 | Node.js (Mock) |
| Notification Service | Email Events | 3004 | Node.js + SQS |
| API Gateway | Routing | 8080 | NGINX Ingress |

## Quick Start

### Local Development

1. **Prerequisites**
   ```bash
   docker --version
   docker-compose --version
   ```

2. **Start Services**
   ```bash
   docker-compose up -d
   ```

3. **Access Application**
   - Frontend: http://localhost:3000
   - API Gateway: http://localhost:8080

### AWS EKS Deployment

1. **Setup Infrastructure** (Manual - see AWS-DEPLOYMENT-GUIDE.md)
   ```bash
   # Create EKS cluster, DynamoDB tables, SQS queue
   # Follow AWS-DEPLOYMENT-GUIDE.md for step-by-step instructions
   ```

2. **Deploy Application**
   ```bash
   chmod +x deploy-app-only.sh
   ./deploy-app-only.sh
   ```

## Key Features Demonstrated

### Microservices Patterns
- ✅ Independent deployments
- ✅ Service-to-service communication
- ✅ Event-driven architecture
- ✅ Database per service

### Kubernetes Primitives
- ✅ Deployments with health checks
- ✅ Services for internal communication
- ✅ Ingress for external access
- ✅ HPA for auto-scaling
- ✅ ConfigMaps and Secrets

### AWS Integration
- ✅ EKS cluster with managed nodes
- ✅ DynamoDB for data persistence
- ✅ SQS for async messaging
- ✅ IAM roles with OIDC
- ✅ VPC with public/private subnets

### Production Readiness
- ✅ Health checks and readiness probes
- ✅ Resource limits and requests
- ✅ Horizontal Pod Autoscaling
- ✅ Multi-AZ deployment
- ✅ Security best practices

## Business Flow

1. **User Login** → Auth Service validates credentials
2. **Create Order** → Order Service stores in DynamoDB
3. **Payment Processing** → Payment Service (mock) processes payment
4. **Event Publishing** → SQS receives order/payment events
5. **Notifications** → Notification Service sends confirmations
6. **Status Updates** → Order status updated asynchronously

## Monitoring & Observability

```bash
# Check pod status
kubectl get pods -n ecommerce

# View logs
kubectl logs -f deployment/order-service -n ecommerce

# Check HPA status
kubectl get hpa -n ecommerce

# Port forward for testing
kubectl port-forward svc/frontend-service 3000:80 -n ecommerce
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `AWS_REGION` | AWS region | us-east-1 |
| `USERS_TABLE` | DynamoDB users table | users |
| `ORDERS_TABLE` | DynamoDB orders table | orders |
| `SQS_QUEUE_URL` | SQS queue URL | - |
| `JWT_SECRET` | JWT signing secret | your-secret-key |

## Scaling

The architecture supports horizontal scaling:

```bash
# Scale order service
kubectl scale deployment order-service --replicas=5 -n ecommerce

# Update HPA
kubectl patch hpa order-service-hpa -n ecommerce -p '{"spec":{"maxReplicas":20}}'
```

## Security

- JWT-based authentication
- IAM roles with least privilege
- Network policies (can be added)
- Secrets management with Kubernetes Secrets
- Private subnets for worker nodes

## Cost Optimization

- Spot instances for non-critical workloads
- HPA for automatic scaling
- Pay-per-request DynamoDB billing
- NAT Gateway optimization

## Next Steps

1. Add monitoring with Prometheus/Grafana
2. Implement distributed tracing
3. Add CI/CD pipeline
4. Implement circuit breakers
5. Add API rate limiting
6. Implement blue-green deployments

## Troubleshooting

```bash
# Check cluster status
kubectl cluster-info

# Debug pod issues
kubectl describe pod <pod-name> -n ecommerce

# Check ingress
kubectl get ingress -n ecommerce

# View events
kubectl get events -n ecommerce --sort-by='.lastTimestamp'
```