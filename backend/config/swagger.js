const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Feature Flag Manager API',
      version: '1.0.0',
      description: 'A comprehensive feature flag management system API',
      contact: {
        name: 'API Support',
        email: 'support@featureflagmanager.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: process.env.NODE_ENV === 'production' 
          ? 'https://api.featureflagmanager.com' 
          : 'http://localhost:5000',
        description: process.env.NODE_ENV === 'production' 
          ? 'Production server' 
          : 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from login endpoint'
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API key for SDK access'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string', format: 'email' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            role: { 
              type: 'string',
              enum: ['super_admin', 'organization_admin', 'project_admin', 'developer', 'viewer']
            },
            organizations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  organizationId: { type: 'string' },
                  role: { type: 'string', enum: ['admin', 'member', 'viewer'] },
                  joinedAt: { type: 'string', format: 'date-time' }
                }
              }
            },
            createdAt: { type: 'string', format: 'date-time' },
            lastLoginAt: { type: 'string', format: 'date-time' }
          }
        },
        Organization: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            slug: { type: 'string' },
            description: { type: 'string' },
            owner: { $ref: '#/components/schemas/User' },
            members: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  user: { $ref: '#/components/schemas/User' },
                  role: { type: 'string', enum: ['admin', 'member', 'viewer'] },
                  joinedAt: { type: 'string', format: 'date-time' }
                }
              }
            },
            subscription: {
              type: 'object',
              properties: {
                plan: { type: 'string', enum: ['free', 'pro', 'enterprise'] },
                status: { type: 'string', enum: ['active', 'cancelled', 'expired'] },
                limits: {
                  type: 'object',
                  properties: {
                    projects: { type: 'number' },
                    featureFlags: { type: 'number' },
                    environments: { type: 'number' },
                    members: { type: 'number' }
                  }
                }
              }
            },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            slug: { type: 'string' },
            description: { type: 'string' },
            organization: { type: 'string' },
            environments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  key: { type: 'string' },
                  color: { type: 'string' },
                  isActive: { type: 'boolean' }
                }
              }
            },
            apiKeys: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  key: { type: 'string' },
                  environment: { type: 'string' },
                  permissions: { type: 'array', items: { type: 'string' } },
                  lastUsed: { type: 'string', format: 'date-time' },
                  isActive: { type: 'boolean' }
                }
              }
            },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        FeatureFlag: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            key: { type: 'string' },
            description: { type: 'string' },
            project: { type: 'string' },
            type: { type: 'string', enum: ['boolean', 'string', 'number', 'json'] },
            defaultValue: {},
            environments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  enabled: { type: 'boolean' },
                  value: {},
                  rolloutPercentage: { type: 'number', minimum: 0, maximum: 100 },
                  rules: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        conditions: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              attribute: { type: 'string' },
                              operator: { 
                                type: 'string',
                                enum: ['equals', 'not_equals', 'contains', 'not_contains', 'starts_with', 'ends_with', 'in', 'not_in', 'greater_than', 'less_than', 'regex']
                              },
                              value: {}
                            }
                          }
                        },
                        percentage: { type: 'number', minimum: 0, maximum: 100 },
                        value: {},
                        isActive: { type: 'boolean' }
                      }
                    }
                  },
                  lastModified: { type: 'string', format: 'date-time' }
                }
              }
            },
            tags: { type: 'array', items: { type: 'string' } },
            category: { type: 'string', enum: ['release', 'experiment', 'operational', 'permission'] },
            status: { type: 'string', enum: ['active', 'inactive', 'archived'] },
            createdBy: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            code: { type: 'string' },
            details: { type: 'array', items: { type: 'object' } }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./routes/*.js'], // Path to the API files
};

const specs = swaggerJsdoc(options);

const setupSwagger = (app) => {
  // Serve swagger docs
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Feature Flag Manager API Documentation'
  }));

  // Serve swagger.json
  app.get('/api/docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
};

module.exports = { setupSwagger, specs };