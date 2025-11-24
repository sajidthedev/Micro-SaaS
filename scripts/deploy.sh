#!/bin/bash

# Feature Flag Manager - Deployment Script
# Usage: ./deploy.sh [environment] [version]

set -e

ENVIRONMENT=${1:-development}
VERSION=${2:-latest}
COMPOSE_FILE="docker-compose.${ENVIRONMENT}.yml"

echo "🚀 Deploying Feature Flag Manager to ${ENVIRONMENT} environment..."
echo "📦 Version: ${VERSION}"

# Check if environment-specific compose file exists
if [ ! -f "$COMPOSE_FILE" ]; then
    echo "❌ Environment file ${COMPOSE_FILE} not found!"
    echo "Available environments:"
    ls docker-compose.*.yml 2>/dev/null || echo "No environment files found"
    exit 1
fi

# Create necessary directories
mkdir -p logs data/mongodb data/redis

# Set environment variables
export NODE_ENV=$ENVIRONMENT
export VERSION=$VERSION

case $ENVIRONMENT in
    "production")
        echo "🔒 Production deployment detected"
        
        # Validate required environment variables
        required_vars=("JWT_SECRET" "JWT_REFRESH_SECRET" "MONGODB_URI")
        for var in "${required_vars[@]}"; do
            if [ -z "${!var}" ]; then
                echo "❌ Required environment variable $var is not set"
                exit 1
            fi
        done
        
        # Backup database before deployment
        echo "💾 Creating database backup..."
        docker-compose -f $COMPOSE_FILE exec -T mongodb mongodump --out /backup/$(date +%Y%m%d_%H%M%S) || true
        
        # Deploy with zero-downtime strategy
        echo "🔄 Performing rolling update..."
        docker-compose -f $COMPOSE_FILE pull
        docker-compose -f $COMPOSE_FILE up -d --force-recreate --no-deps backend
        
        # Wait for backend to be healthy
        echo "🏥 Waiting for backend health check..."
        timeout 60 bash -c 'until curl -f http://localhost:5000/health; do sleep 2; done'
        
        # Update frontend
        docker-compose -f $COMPOSE_FILE up -d --force-recreate --no-deps frontend
        
        # Wait for frontend to be healthy
        echo "🏥 Waiting for frontend health check..."
        timeout 60 bash -c 'until curl -f http://localhost:3000/; do sleep 2; done'
        
        echo "✅ Production deployment completed successfully"
        ;;
        
    "staging")
        echo "🧪 Staging deployment detected"
        
        # Deploy to staging
        docker-compose -f $COMPOSE_FILE down
        docker-compose -f $COMPOSE_FILE pull
        docker-compose -f $COMPOSE_FILE up -d
        
        # Wait for services to be ready
        echo "⏳ Waiting for services to start..."
        sleep 30
        
        # Run health checks
        echo "🏥 Running health checks..."
        curl -f http://localhost:5000/health || echo "Backend health check failed"
        curl -f http://localhost:3000/ || echo "Frontend health check failed"
        
        echo "✅ Staging deployment completed"
        ;;
        
    "development")
        echo "💻 Development deployment detected"
        
        # Simple development deployment
        docker-compose -f $COMPOSE_FILE down
        docker-compose -f $COMPOSE_FILE up -d --build
        
        echo "✅ Development environment started"
        echo "🔗 Backend: http://localhost:5000"
        echo "🔗 Frontend: http://localhost:3000"
        echo "🔗 MongoDB: mongodb://localhost:27017"
        ;;
        
    *)
        echo "❌ Unknown environment: $ENVIRONMENT"
        echo "Supported environments: development, staging, production"
        exit 1
        ;;
esac

# Show running services
echo ""
echo "📊 Running services:"
docker-compose -f $COMPOSE_FILE ps

# Show logs for debugging
echo ""
echo "📝 Recent logs:"
docker-compose -f $COMPOSE_FILE logs --tail=20

echo ""
echo "🎉 Deployment completed successfully!"
echo "💡 Use 'docker-compose -f $COMPOSE_FILE logs -f' to follow logs"