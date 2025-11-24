const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        error: 'Access token required',
        code: 'TOKEN_REQUIRED'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).populate('organizations.organizationId');

    if (!user || !user.isActive) {
      return res.status(401).json({
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid token',
        code: 'INVALID_TOKEN'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }

    console.error('Authentication error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
};

const requireOrganizationAccess = (requiredRole = 'member') => {
  return async (req, res, next) => {
    try {
      const organizationId = req.params.organizationId || req.body.organizationId || req.query.organizationId;

      if (!organizationId) {
        return res.status(400).json({
          error: 'Organization ID required',
          code: 'ORGANIZATION_ID_REQUIRED'
        });
      }

      const hasPermission = req.user.hasOrganizationPermission(organizationId, requiredRole);

      if (!hasPermission) {
        return res.status(403).json({
          error: 'Insufficient permissions for this organization',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }

      req.organizationId = organizationId;
      next();
    } catch (error) {
      console.error('Organization access error:', error);
      return res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  };
};

const requireProjectAccess = (requiredPermission = null) => {
  return async (req, res, next) => {
    try {
      const projectId = req.params.projectId || req.body.projectId || req.query.projectId;

      if (!projectId) {
        return res.status(400).json({
          error: 'Project ID required',
          code: 'PROJECT_ID_REQUIRED'
        });
      }

      const Project = require('../models/Project');
      const project = await Project.findById(projectId);

      if (!project) {
        return res.status(404).json({
          error: 'Project not found',
          code: 'PROJECT_NOT_FOUND'
        });
      }

      // Check organization access first
      const hasOrgAccess = req.user.hasOrganizationPermission(project.organization, 'member');
      if (!hasOrgAccess) {
        return res.status(403).json({
          error: 'No access to project organization',
          code: 'NO_ORGANIZATION_ACCESS'
        });
      }

      // Check specific project permission if required
      if (requiredPermission) {
        const hasProjectPermission = project.hasPermission(req.user._id, requiredPermission);
        if (!hasProjectPermission) {
          return res.status(403).json({
            error: `Insufficient project permissions: ${requiredPermission}`,
            code: 'INSUFFICIENT_PROJECT_PERMISSIONS'
          });
        }
      }

      req.project = project;
      next();
    } catch (error) {
      console.error('Project access error:', error);
      return res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  };
};

const validateApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'] || req.query.apiKey;

    if (!apiKey) {
      return res.status(401).json({
        error: 'API key required',
        code: 'API_KEY_REQUIRED'
      });
    }

    const Project = require('../models/Project');
    const project = await Project.findOne({
      'apiKeys.key': apiKey,
      'apiKeys.isActive': true
    });

    if (!project) {
      return res.status(401).json({
        error: 'Invalid API key',
        code: 'INVALID_API_KEY'
      });
    }

    const apiKeyData = project.apiKeys.find(key => key.key === apiKey);
    
    // Update last used timestamp
    apiKeyData.lastUsed = new Date();
    await project.save();

    req.project = project;
    req.apiKey = apiKeyData;
    next();
  } catch (error) {
    console.error('API key validation error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
};

module.exports = {
  authenticateToken,
  requireOrganizationAccess,
  requireProjectAccess,
  validateApiKey
};