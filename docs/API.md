# 🔧 API Documentation

## Overview

The Feature Flag Manager provides a comprehensive RESTful API for managing organizations, projects, feature flags, and user authentication. This documentation covers all available endpoints, request/response formats, and authentication requirements.

## Base URL

- **Development**: `http://localhost:5000/api`
- **Staging**: `https://staging-api.featureflagmanager.com/api`
- **Production**: `https://api.featureflagmanager.com/api`

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```http
Authorization: Bearer <your-jwt-token>
```

### Token Lifecycle

- **Access Token**: Valid for 15 minutes
- **Refresh Token**: Valid for 7 days
- **Automatic Refresh**: Use refresh token to get new access token

## Error Handling

All API responses follow a consistent error format:

```json
{
  "error": {
    "message": "Human readable error message",
    "code": "ERROR_CODE",
    "details": {
      "field": "Specific validation error"
    },
    "timestamp": "2023-01-01T00:00:00.000Z",
    "requestId": "req_123456789"
  }
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `422` - Validation Error
- `429` - Rate Limit Exceeded
- `500` - Internal Server Error

## Authentication Endpoints

### Register User

Create a new user account and organization.

```http
POST /auth/register
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "organizationName": "My Company"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "owner",
      "organization": {
        "id": "org_123",
        "name": "My Company"
      }
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login User

Authenticate user and receive tokens.

```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "owner",
      "organization": {
        "id": "org_123",
        "name": "My Company"
      }
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Refresh Token

Get a new access token using refresh token.

```http
POST /auth/refresh
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Logout

Invalidate refresh token.

```http
POST /auth/logout
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## Organization Endpoints

### Get Organization

Get current user's organization details.

```http
GET /organization
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "org_123",
    "name": "My Company",
    "members": [
      {
        "id": "user_123",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "owner",
        "joinedAt": "2023-01-01T00:00:00.000Z"
      }
    ],
    "projectCount": 5,
    "flagCount": 23,
    "createdAt": "2023-01-01T00:00:00.000Z",
    "updatedAt": "2023-01-01T00:00:00.000Z"
  }
}
```

### Update Organization

Update organization details.

```http
PUT /organization
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "name": "Updated Company Name"
}
```

### Invite User

Invite a user to join the organization.

```http
POST /organization/invite
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "role": "admin"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "invitationId": "inv_123",
    "email": "newuser@example.com",
    "role": "admin",
    "expiresAt": "2023-01-08T00:00:00.000Z"
  }
}
```

## Project Endpoints

### List Projects

Get all projects in the organization.

```http
GET /projects
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `search` (optional): Search term

**Response:**
```json
{
  "success": true,
  "data": {
    "projects": [
      {
        "id": "proj_123",
        "name": "Web Application",
        "description": "Main web application project",
        "environments": ["development", "staging", "production"],
        "flagCount": 15,
        "createdAt": "2023-01-01T00:00:00.000Z",
        "updatedAt": "2023-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

### Create Project

Create a new project.

```http
POST /projects
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "name": "Mobile App",
  "description": "Mobile application project",
  "environments": ["development", "staging", "production"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "proj_124",
    "name": "Mobile App",
    "description": "Mobile application project",
    "environments": ["development", "staging", "production"],
    "flagCount": 0,
    "createdAt": "2023-01-01T00:00:00.000Z",
    "updatedAt": "2023-01-01T00:00:00.000Z"
  }
}
```

### Get Project

Get a specific project by ID.

```http
GET /projects/{projectId}
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "proj_123",
    "name": "Web Application",
    "description": "Main web application project",
    "environments": ["development", "staging", "production"],
    "flags": [
      {
        "id": "flag_123",
        "key": "new-checkout-flow",
        "name": "New Checkout Flow",
        "type": "boolean",
        "enabled": true
      }
    ],
    "createdAt": "2023-01-01T00:00:00.000Z",
    "updatedAt": "2023-01-01T00:00:00.000Z"
  }
}
```

### Update Project

Update an existing project.

```http
PUT /projects/{projectId}
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "name": "Updated Web Application",
  "description": "Updated description",
  "environments": ["development", "staging", "production", "demo"]
}
```

### Delete Project

Delete a project and all its feature flags.

```http
DELETE /projects/{projectId}
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Response:**
```json
{
  "success": true,
  "message": "Project deleted successfully"
}
```

## Feature Flag Endpoints

### List Feature Flags

Get all feature flags for a project.

```http
GET /projects/{projectId}/flags
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Query Parameters:**
- `environment` (optional): Filter by environment
- `enabled` (optional): Filter by enabled status (true/false)
- `type` (optional): Filter by flag type (boolean, string, number, json)
- `search` (optional): Search term

**Response:**
```json
{
  "success": true,
  "data": {
    "flags": [
      {
        "id": "flag_123",
        "key": "new-checkout-flow",
        "name": "New Checkout Flow",
        "description": "Enable the new checkout flow for users",
        "type": "boolean",
        "environments": {
          "development": {
            "enabled": true,
            "value": true,
            "rules": []
          },
          "staging": {
            "enabled": true,
            "value": true,
            "rules": []
          },
          "production": {
            "enabled": false,
            "value": false,
            "rules": []
          }
        },
        "tags": ["checkout", "ui"],
        "createdAt": "2023-01-01T00:00:00.000Z",
        "updatedAt": "2023-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Create Feature Flag

Create a new feature flag.

```http
POST /projects/{projectId}/flags
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "key": "dark-theme",
  "name": "Dark Theme",
  "description": "Enable dark theme for the application",
  "type": "boolean",
  "defaultValue": false,
  "tags": ["ui", "theme"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "flag_124",
    "key": "dark-theme",
    "name": "Dark Theme",
    "description": "Enable dark theme for the application",
    "type": "boolean",
    "environments": {
      "development": {
        "enabled": false,
        "value": false,
        "rules": []
      },
      "staging": {
        "enabled": false,
        "value": false,
        "rules": []
      },
      "production": {
        "enabled": false,
        "value": false,
        "rules": []
      }
    },
    "tags": ["ui", "theme"],
    "createdAt": "2023-01-01T00:00:00.000Z",
    "updatedAt": "2023-01-01T00:00:00.000Z"
  }
}
```

### Get Feature Flag

Get a specific feature flag.

```http
GET /projects/{projectId}/flags/{flagId}
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

### Update Feature Flag

Update an existing feature flag.

```http
PUT /projects/{projectId}/flags/{flagId}
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "name": "Updated Dark Theme",
  "description": "Updated description",
  "environments": {
    "production": {
      "enabled": true,
      "value": true,
      "rules": [
        {
          "type": "user_attribute",
          "attribute": "plan",
          "operator": "equals",
          "value": "premium"
        }
      ]
    }
  }
}
```

### Delete Feature Flag

Delete a feature flag.

```http
DELETE /projects/{projectId}/flags/{flagId}
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

### Toggle Feature Flag

Quickly enable/disable a feature flag for a specific environment.

```http
POST /projects/{projectId}/flags/{flagId}/toggle
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Request Body:**
```json
{
  "environment": "production",
  "enabled": true
}
```

## SDK Endpoints

### Evaluate Feature Flags

Evaluate feature flags for a given context (used by SDK).

```http
POST /sdk/evaluate
```

**Headers:**
```http
Authorization: Bearer <sdk-api-key>
X-Environment: production
```

**Request Body:**
```json
{
  "context": {
    "userId": "user_123",
    "email": "user@example.com",
    "plan": "premium",
    "country": "US"
  },
  "flags": ["new-checkout-flow", "dark-theme", "premium-features"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "flags": {
      "new-checkout-flow": {
        "enabled": true,
        "value": true,
        "reason": "default_value"
      },
      "dark-theme": {
        "enabled": false,
        "value": false,
        "reason": "flag_disabled"
      },
      "premium-features": {
        "enabled": true,
        "value": true,
        "reason": "user_match"
      }
    },
    "context": {
      "userId": "user_123",
      "email": "user@example.com",
      "plan": "premium",
      "country": "US"
    }
  }
}
```

### Get All Flags for Environment

Get all flags for a specific environment (used by SDK for initial load).

```http
GET /sdk/flags
```

**Headers:**
```http
Authorization: Bearer <sdk-api-key>
X-Environment: production
```

**Response:**
```json
{
  "success": true,
  "data": {
    "flags": {
      "new-checkout-flow": {
        "enabled": true,
        "value": true,
        "type": "boolean",
        "rules": []
      },
      "theme-color": {
        "enabled": true,
        "value": "blue",
        "type": "string",
        "rules": []
      }
    },
    "environment": "production",
    "lastModified": "2023-01-01T00:00:00.000Z"
  }
}
```

## Analytics Endpoints

### Get Flag Usage Analytics

Get usage analytics for feature flags.

```http
GET /analytics/flags
```

**Headers:**
```http
Authorization: Bearer <access-token>
```

**Query Parameters:**
- `projectId` (optional): Filter by project
- `environment` (optional): Filter by environment
- `startDate` (optional): Start date (ISO 8601)
- `endDate` (optional): End date (ISO 8601)

**Response:**
```json
{
  "success": true,
  "data": {
    "flags": [
      {
        "flagKey": "new-checkout-flow",
        "evaluations": 15432,
        "uniqueUsers": 1234,
        "environments": {
          "production": {
            "evaluations": 12000,
            "uniqueUsers": 1000
          },
          "staging": {
            "evaluations": 3432,
            "uniqueUsers": 234
          }
        }
      }
    ],
    "totalEvaluations": 45678,
    "totalUniqueUsers": 3456,
    "dateRange": {
      "startDate": "2023-01-01T00:00:00.000Z",
      "endDate": "2023-01-07T23:59:59.999Z"
    }
  }
}
```

## Health Check Endpoints

### API Health Check

Check API server health.

```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-01-01T00:00:00.000Z",
  "version": "1.0.0",
  "services": {
    "database": "healthy",
    "redis": "healthy",
    "socket": "healthy"
  },
  "uptime": 3600
}
```

## Rate Limiting

The API implements rate limiting to ensure fair usage:

- **Authentication endpoints**: 5 requests per 15 minutes per IP
- **General API endpoints**: 100 requests per 15 minutes per user
- **SDK endpoints**: 1000 requests per 15 minutes per API key

When rate limit is exceeded, the API returns a `429` status code with headers:

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1640995200
Retry-After: 900
```

## Webhook Support

The API supports webhooks for real-time notifications of flag changes.

### Configure Webhook

```http
POST /organization/webhooks
```

**Request Body:**
```json
{
  "url": "https://your-app.com/webhooks/feature-flags",
  "events": ["flag.created", "flag.updated", "flag.deleted"],
  "secret": "your-webhook-secret"
}
```

### Webhook Payload

```json
{
  "event": "flag.updated",
  "timestamp": "2023-01-01T00:00:00.000Z",
  "data": {
    "flag": {
      "id": "flag_123",
      "key": "new-checkout-flow",
      "environment": "production",
      "enabled": true,
      "value": true
    },
    "organization": {
      "id": "org_123",
      "name": "My Company"
    },
    "user": {
      "id": "user_123",
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

## SDK Integration

For detailed SDK integration examples, see the [SDK Documentation](../sdk/README.md).

### API Key Management

SDK API keys are separate from user JWT tokens and provide project-level access:

1. Generate API key in the dashboard
2. Configure SDK with API key and environment
3. SDK handles authentication automatically

### Real-time Updates

The API supports WebSocket connections for real-time flag updates:

```javascript
// Connection established automatically by SDK
socket.on('flag.updated', (data) => {
  console.log('Flag updated:', data);
});
```

## Postman Collection

A complete Postman collection is available at `/api/postman-collection.json` with pre-configured requests and environment variables.

## OpenAPI Specification

The complete OpenAPI 3.0 specification is available at `/api/docs/swagger.json` and can be viewed at `/api-docs`.