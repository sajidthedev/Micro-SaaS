# 🚀 Deployment Guide

This guide covers deploying the Feature Flag Manager in various environments, from local development to production-ready deployments.

## Table of Contents

- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Development Deployment](#development-deployment)
- [Production Deployment](#production-deployment)
- [Cloud Deployments](#cloud-deployments)
- [Monitoring & Maintenance](#monitoring--maintenance)
- [Troubleshooting](#troubleshooting)

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- Git

### 1-Minute Deployment

```bash
# Clone the repository
git clone https://github.com/your-org/feature-flag-manager.git
cd feature-flag-manager

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Documentation: http://localhost:5000/api-docs

## Environment Configuration

### Environment Variables

Create `.env` files for each environment:

#### Backend Environment Variables

```bash
# backend/.env
NODE_ENV=production
PORT=5000

# Database
MONGODB_URI=mongodb://username:password@localhost:27017/featureflag
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# WebSocket
SOCKET_CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# External Services
EMAIL_SERVICE_URL=
EMAIL_API_KEY=
ANALYTICS_API_KEY=
```

#### Frontend Environment Variables

```bash
# frontend/.env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
REACT_APP_ENVIRONMENT=production
```

#### SDK Environment Variables

```bash
# sdk/.env
NPM_TOKEN=your-npm-token-for-publishing
```

### Security Considerations

**Critical Security Settings:**

1. **Change Default Secrets**: Always change JWT secrets in production
2. **Use Strong Passwords**: Generate secure database passwords
3. **Enable HTTPS**: Use SSL certificates in production
4. **Restrict CORS**: Set specific origins instead of wildcards
5. **Database Security**: Enable authentication and use connection strings with credentials

## Development Deployment

### Docker Compose (Recommended)

```bash
# Start development environment
docker-compose -f docker-compose.yml up -d

# With build cache clearing
docker-compose up -d --build --force-recreate

# Stop services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

### Manual Development Setup

```bash
# 1. Start databases
docker run -d --name mongo -p 27017:27017 mongo:6.0
docker run -d --name redis -p 6379:6379 redis:7-alpine

# 2. Backend
cd backend
npm install
npm run dev

# 3. Frontend
cd frontend
npm install
npm start

# 4. SDK (optional)
cd sdk
npm install
npm run build
```

### Development Scripts

```bash
# Install all dependencies
npm run install:all

# Start all services in development mode
npm run dev

# Run all tests
npm run test:all

# Build all components
npm run build:all

# Clean all build artifacts
npm run clean:all
```

## Production Deployment

### Docker Compose Production

```bash
# Set environment variables
export MONGO_ROOT_USERNAME=admin
export MONGO_ROOT_PASSWORD=secure-password
export JWT_SECRET=your-production-jwt-secret
export JWT_REFRESH_SECRET=your-production-refresh-secret
export GITHUB_REPOSITORY=your-org/feature-flag-manager
export VERSION=latest

# Deploy production stack
docker-compose -f docker-compose.production.yml up -d

# Check deployment
./scripts/health-check.sh production
```

### Production Docker Compose File

The production configuration includes:

- **Load Balancer**: Nginx with SSL termination
- **High Availability**: Multiple replicas of each service
- **Persistent Storage**: Named volumes for data persistence
- **Health Checks**: Built-in health monitoring
- **Security**: Production security configurations

### SSL Certificate Setup

```bash
# Create SSL directory
mkdir -p nginx/ssl

# Option 1: Let's Encrypt (recommended)
certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# Copy certificates
cp /etc/letsencrypt/live/your-domain.com/fullchain.pem nginx/ssl/cert.pem
cp /etc/letsencrypt/live/your-domain.com/privkey.pem nginx/ssl/key.pem

# Option 2: Self-signed (development only)
openssl req -x509 -newkey rsa:4096 -keyout nginx/ssl/key.pem -out nginx/ssl/cert.pem -days 365 -nodes
```

### Database Backup & Restore

```bash
# Backup MongoDB
docker exec featureflag-mongodb-prod mongodump --out /backup/$(date +%Y%m%d_%H%M%S)

# Restore MongoDB
docker exec featureflag-mongodb-prod mongorestore /backup/20231201_120000

# Backup Redis
docker exec featureflag-redis-prod redis-cli BGSAVE

# Copy Redis backup
docker cp featureflag-redis-prod:/data/dump.rdb ./backup/redis-$(date +%Y%m%d_%H%M%S).rdb
```

## Cloud Deployments

### AWS Deployment

#### Using AWS ECS

```yaml
# docker-compose.aws.yml
version: '3.8'
services:
  backend:
    image: your-account.dkr.ecr.region.amazonaws.com/feature-flag-backend:latest
    environment:
      MONGODB_URI: ${MONGODB_URI}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
    logging:
      driver: awslogs
      options:
        awslogs-group: /ecs/feature-flag-manager
        awslogs-region: us-east-1
```

#### Terraform Configuration

```hcl
# main.tf
resource "aws_ecs_cluster" "feature_flag_cluster" {
  name = "feature-flag-manager"
  
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_ecs_service" "backend" {
  name            = "feature-flag-backend"
  cluster         = aws_ecs_cluster.feature_flag_cluster.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = 2
  
  load_balancer {
    target_group_arn = aws_lb_target_group.backend.arn
    container_name   = "backend"
    container_port   = 5000
  }
}
```

### Google Cloud Platform

#### Using Google Cloud Run

```bash
# Build and push to Google Container Registry
gcloud builds submit --tag gcr.io/PROJECT_ID/feature-flag-backend backend/
gcloud builds submit --tag gcr.io/PROJECT_ID/feature-flag-frontend frontend/

# Deploy to Cloud Run
gcloud run deploy feature-flag-backend \
  --image gcr.io/PROJECT_ID/feature-flag-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars="MONGODB_URI=$MONGODB_URI"

gcloud run deploy feature-flag-frontend \
  --image gcr.io/PROJECT_ID/feature-flag-frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Microsoft Azure

#### Using Azure Container Instances

```bash
# Create resource group
az group create --name feature-flag-rg --location eastus

# Deploy backend
az container create \
  --resource-group feature-flag-rg \
  --name feature-flag-backend \
  --image your-registry.azurecr.io/feature-flag-backend:latest \
  --dns-name-label feature-flag-api \
  --ports 5000 \
  --environment-variables MONGODB_URI=$MONGODB_URI JWT_SECRET=$JWT_SECRET

# Deploy frontend
az container create \
  --resource-group feature-flag-rg \
  --name feature-flag-frontend \
  --image your-registry.azurecr.io/feature-flag-frontend:latest \
  --dns-name-label feature-flag-app \
  --ports 3000
```

### Kubernetes Deployment

```yaml
# k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: feature-flag-manager

---
# k8s/backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: feature-flag-manager
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: ghcr.io/your-org/feature-flag-manager-backend:latest
        ports:
        - containerPort: 5000
        env:
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: mongodb-uri
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: jwt-secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
```

Apply Kubernetes manifests:

```bash
# Deploy to Kubernetes
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n feature-flag-manager

# View logs
kubectl logs -f deployment/backend -n feature-flag-manager
```

## CI/CD Deployment

### GitHub Actions Deployment

The project includes comprehensive GitHub Actions workflows:

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]
    tags: ['v*']

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    
    steps:
    - name: Deploy to production
      run: |
        # Your deployment commands here
        ./scripts/deploy.sh production ${{ github.ref_name }}
```

### Deployment Environments

Configure GitHub environments:

1. **Development**: Auto-deploy from `develop` branch
2. **Staging**: Auto-deploy from `develop` branch with manual approval
3. **Production**: Auto-deploy from `main` branch with manual approval

### Environment Secrets

Configure these secrets in GitHub:

- `DOCKER_REGISTRY_TOKEN`
- `PRODUCTION_SSH_KEY`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`

## Monitoring & Maintenance

### Health Checks

```bash
# Automated health check script
./scripts/health-check.sh production

# Manual checks
curl -f https://api.yourdomain.com/health
curl -f https://yourdomain.com/health
```

### Log Management

```bash
# View application logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Log rotation setup
logrotate -f /etc/logrotate.d/feature-flag-manager
```

### Performance Monitoring

Install monitoring tools:

```bash
# Prometheus + Grafana
docker-compose -f docker-compose.monitoring.yml up -d

# Access Grafana
open http://localhost:3001
```

### Database Maintenance

```bash
# MongoDB maintenance
docker exec featureflag-mongodb-prod mongo --eval "db.runCommand({compact: 'featureFlags'})"

# Redis maintenance
docker exec featureflag-redis-prod redis-cli BGREWRITEAOF
```

### Updates and Patches

```bash
# Update to latest version
git pull origin main
docker-compose pull
docker-compose up -d --force-recreate

# Rollback if needed
docker-compose up -d --force-recreate ghcr.io/your-org/feature-flag-manager-backend:v1.0.0
```

## Troubleshooting

### Common Issues

#### 1. Database Connection Issues

```bash
# Check MongoDB connection
docker exec featureflag-mongodb-prod mongosh --eval "db.runCommand('ping')"

# Check Redis connection
docker exec featureflag-redis-prod redis-cli ping
```

#### 2. Memory Issues

```bash
# Check container memory usage
docker stats

# Increase memory limits in docker-compose.yml
deploy:
  resources:
    limits:
      memory: 1G
```

#### 3. Port Conflicts

```bash
# Check port usage
netstat -tulpn | grep :5000

# Change ports in docker-compose.yml
ports:
  - "5001:5000"  # Change external port
```

#### 4. SSL Certificate Issues

```bash
# Verify certificate
openssl x509 -in nginx/ssl/cert.pem -text -noout

# Test SSL connection
openssl s_client -connect yourdomain.com:443
```

### Debug Mode

Enable debug mode for troubleshooting:

```bash
# Backend debug mode
NODE_ENV=development DEBUG=* npm run dev

# Frontend debug mode
REACT_APP_DEBUG=true npm start

# Docker debug mode
docker-compose -f docker-compose.yml -f docker-compose.debug.yml up -d
```

### Performance Tuning

#### Database Optimization

```javascript
// Add database indexes
db.featureFlags.createIndex({ "organization": 1, "project": 1, "key": 1 })
db.users.createIndex({ "email": 1 }, { unique: true })
db.organizations.createIndex({ "name": 1 })
```

#### Redis Configuration

```bash
# Optimize Redis
redis-cli CONFIG SET maxmemory 256mb
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

#### Nginx Optimization

```nginx
# nginx performance tuning
worker_processes auto;
worker_connections 1024;
keepalive_timeout 65;
gzip on;
gzip_types text/plain text/css application/json application/javascript;
```

## Backup and Recovery

### Automated Backups

```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)

# MongoDB backup
docker exec featureflag-mongodb-prod mongodump --out /backup/mongo_$DATE

# Redis backup
docker exec featureflag-redis-prod redis-cli BGSAVE
docker cp featureflag-redis-prod:/data/dump.rdb ./backup/redis_$DATE.rdb

# Upload to cloud storage
aws s3 cp ./backup/ s3://your-backup-bucket/feature-flag-manager/ --recursive
```

### Disaster Recovery

1. **Database Recovery**: Restore from latest backup
2. **Application Recovery**: Redeploy from Git
3. **Configuration Recovery**: Restore environment variables
4. **DNS Recovery**: Update DNS records if needed

## Security Checklist

- [ ] Change all default passwords and secrets
- [ ] Enable HTTPS with valid SSL certificates
- [ ] Configure proper CORS origins
- [ ] Enable database authentication
- [ ] Set up proper firewall rules
- [ ] Enable audit logging
- [ ] Regular security updates
- [ ] Monitor for vulnerabilities
- [ ] Backup encryption keys
- [ ] Test disaster recovery procedures

## Support

For deployment issues:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review application logs
3. Check system resources
4. Consult the [Architecture Guide](ARCHITECTURE.md)
5. Open an issue on GitHub

---

This deployment guide should cover most production scenarios. Always test deployments in a staging environment before applying to production.