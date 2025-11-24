#!/bin/bash

# Health check script for Feature Flag Manager
# Usage: ./health-check.sh [environment]

ENVIRONMENT=${1:-development}
BASE_URL="http://localhost"

case $ENVIRONMENT in
    "production")
        BASE_URL="https://your-production-domain.com"
        ;;
    "staging")
        BASE_URL="https://staging.your-domain.com"
        ;;
    "development")
        BASE_URL="http://localhost"
        ;;
esac

echo "🏥 Running health checks for $ENVIRONMENT environment..."
echo "🔗 Base URL: $BASE_URL"

# Backend health check
echo "🔍 Checking backend service..."
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL:5000/health)

if [ "$BACKEND_STATUS" = "200" ]; then
    echo "✅ Backend service is healthy"
else
    echo "❌ Backend service is unhealthy (HTTP $BACKEND_STATUS)"
    exit 1
fi

# Frontend health check
echo "🔍 Checking frontend service..."
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL:3000/)

if [ "$FRONTEND_STATUS" = "200" ]; then
    echo "✅ Frontend service is healthy"
else
    echo "❌ Frontend service is unhealthy (HTTP $FRONTEND_STATUS)"
    exit 1
fi

# Database connectivity check
echo "🔍 Checking database connectivity..."
DB_STATUS=$(curl -s "$BASE_URL:5000/api/health" | grep -o '"database":"healthy"' || echo "failed")

if [ "$DB_STATUS" = '"database":"healthy"' ]; then
    echo "✅ Database connection is healthy"
else
    echo "❌ Database connection is unhealthy"
    exit 1
fi

# WebSocket connectivity check
echo "🔍 Checking WebSocket connectivity..."
WS_STATUS=$(curl -s "$BASE_URL:5000/socket.io/" | grep -o "socket.io" || echo "failed")

if [ "$WS_STATUS" = "socket.io" ]; then
    echo "✅ WebSocket service is healthy"
else
    echo "❌ WebSocket service is unhealthy"
    exit 1
fi

echo ""
echo "🎉 All health checks passed successfully!"
echo "✅ System is ready to serve traffic"