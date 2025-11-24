const express = require('express');
const { body, validationResult, query } = require('express-validator');
const FeatureFlag = require('../models/FeatureFlag');
const { requireProjectAccess, validateApiKey } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/feature-flags:
 *   get:
 *     summary: Get feature flags for a project
 *     tags: [Feature Flags]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: environment
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, archived]
 *     responses:
 *       200:
 *         description: Feature flags retrieved successfully
 */
router.get('/', [
  query('projectId').isMongoId(),
  query('environment').optional().isString(),
  query('status').optional().isIn(['active', 'inactive', 'archived'])
], requireProjectAccess(), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { environment, status = 'active' } = req.query;
    const project = req.project;

    // Get user's accessible environments
    const userEnvironments = project.getUserEnvironments(req.user._id);

    const query = {
      project: project._id,
      status
    };

    const featureFlags = await FeatureFlag.find(query)
      .populate('createdBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    // Filter flags based on user's environment access
    const filteredFlags = featureFlags.map(flag => {
      const flagObj = flag.toObject();
      
      // Filter environments based on user access
      flagObj.environments = flag.environments.filter(env => 
        userEnvironments.includes(env.name) || 
        !environment || 
        env.name === environment
      );

      return flagObj;
    });

    res.json({
      featureFlags: filteredFlags,
      total: filteredFlags.length,
      project: {
        id: project._id,
        name: project.name,
        slug: project.slug
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/feature-flags:
 *   post:
 *     summary: Create new feature flag
 *     tags: [Feature Flags]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - key
 *               - projectId
 *             properties:
 *               name:
 *                 type: string
 *               key:
 *                 type: string
 *               description:
 *                 type: string
 *               projectId:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [boolean, string, number, json]
 *               defaultValue:
 *                 type: object
 *               category:
 *                 type: string
 *                 enum: [release, experiment, operational, permission]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Feature flag created successfully
 */
router.post('/', requireProjectAccess('canCreateFlags'), [
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('key').trim().matches(/^[a-zA-Z0-9_-]+$/),
  body('description').optional().isLength({ max: 500 }),
  body('projectId').isMongoId(),
  body('type').optional().isIn(['boolean', 'string', 'number', 'json']),
  body('category').optional().isIn(['release', 'experiment', 'operational', 'permission']),
  body('tags').optional().isArray()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      name,
      key,
      description,
      projectId,
      type = 'boolean',
      defaultValue,
      category = 'release',
      tags = []
    } = req.body;

    const project = req.project;

    // Check if flag key already exists in project
    const existingFlag = await FeatureFlag.findOne({
      project: projectId,
      key
    });

    if (existingFlag) {
      return res.status(400).json({
        error: 'Feature flag key already exists in this project',
        code: 'DUPLICATE_FLAG_KEY'
      });
    }

    // Set appropriate default value based on type
    let finalDefaultValue = defaultValue;
    if (finalDefaultValue === undefined) {
      switch (type) {
        case 'boolean':
          finalDefaultValue = false;
          break;
        case 'string':
          finalDefaultValue = '';
          break;
        case 'number':
          finalDefaultValue = 0;
          break;
        case 'json':
          finalDefaultValue = {};
          break;
      }
    }

    // Create environments for the flag based on project environments
    const environments = project.environments
      .filter(env => env.isActive)
      .map(env => ({
        name: env.name,
        enabled: false,
        value: finalDefaultValue,
        rules: [],
        rolloutPercentage: 0,
        lastModified: new Date(),
        lastModifiedBy: req.user._id
      }));

    const featureFlag = new FeatureFlag({
      name,
      key,
      description,
      project: projectId,
      organization: project.organization,
      type,
      defaultValue: finalDefaultValue,
      environments,
      tags,
      category,
      createdBy: req.user._id
    });

    await featureFlag.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`project:${projectId}`).emit('featureFlag:created', {
      featureFlag: featureFlag.toObject(),
      user: {
        id: req.user._id,
        name: `${req.user.firstName} ${req.user.lastName}`
      }
    });

    res.status(201).json({
      message: 'Feature flag created successfully',
      featureFlag: {
        id: featureFlag._id,
        name: featureFlag.name,
        key: featureFlag.key,
        description: featureFlag.description,
        type: featureFlag.type,
        defaultValue: featureFlag.defaultValue,
        environments: featureFlag.environments,
        tags: featureFlag.tags,
        category: featureFlag.category,
        status: featureFlag.status,
        createdAt: featureFlag.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/feature-flags/{flagId}:
 *   get:
 *     summary: Get feature flag details
 *     tags: [Feature Flags]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: flagId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Feature flag retrieved successfully
 */
router.get('/:flagId', async (req, res, next) => {
  try {
    const featureFlag = await FeatureFlag.findById(req.params.flagId)
      .populate('createdBy', 'firstName lastName email')
      .populate('project', 'name slug')
      .populate('environments.lastModifiedBy', 'firstName lastName email');

    if (!featureFlag) {
      return res.status(404).json({
        error: 'Feature flag not found',
        code: 'FLAG_NOT_FOUND'
      });
    }

    // Check if user has access to this flag's project
    const hasAccess = req.user.hasOrganizationPermission(featureFlag.organization, 'member');
    if (!hasAccess) {
      return res.status(403).json({
        error: 'No access to this feature flag',
        code: 'NO_ACCESS'
      });
    }

    res.json({
      featureFlag: featureFlag.toObject()
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/feature-flags/{flagId}/toggle:
 *   post:
 *     summary: Toggle feature flag in environment
 *     tags: [Feature Flags]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: flagId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - environment
 *             properties:
 *               environment:
 *                 type: string
 *               enabled:
 *                 type: boolean
 *               value:
 *                 type: object
 *               rolloutPercentage:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *     responses:
 *       200:
 *         description: Feature flag toggled successfully
 */
router.post('/:flagId/toggle', [
  body('environment').isString().isLength({ min: 1 }),
  body('enabled').optional().isBoolean(),
  body('rolloutPercentage').optional().isInt({ min: 0, max: 100 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { environment, enabled, value, rolloutPercentage } = req.body;
    
    const featureFlag = await FeatureFlag.findById(req.params.flagId);
    if (!featureFlag) {
      return res.status(404).json({
        error: 'Feature flag not found',
        code: 'FLAG_NOT_FOUND'
      });
    }

    // Check access
    const hasAccess = req.user.hasOrganizationPermission(featureFlag.organization, 'member');
    if (!hasAccess) {
      return res.status(403).json({
        error: 'No access to this feature flag',
        code: 'NO_ACCESS'
      });
    }

    // Find environment
    const envIndex = featureFlag.environments.findIndex(env => env.name === environment);
    if (envIndex === -1) {
      return res.status(404).json({
        error: 'Environment not found',
        code: 'ENVIRONMENT_NOT_FOUND'
      });
    }

    // Update environment
    if (enabled !== undefined) {
      featureFlag.environments[envIndex].enabled = enabled;
    }
    if (value !== undefined) {
      featureFlag.environments[envIndex].value = value;
    }
    if (rolloutPercentage !== undefined) {
      featureFlag.environments[envIndex].rolloutPercentage = rolloutPercentage;
    }

    featureFlag.environments[envIndex].lastModified = new Date();
    featureFlag.environments[envIndex].lastModifiedBy = req.user._id;

    await featureFlag.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`project:${featureFlag.project}`).emit('featureFlag:updated', {
      flagId: featureFlag._id,
      environment,
      enabled: featureFlag.environments[envIndex].enabled,
      value: featureFlag.environments[envIndex].value,
      rolloutPercentage: featureFlag.environments[envIndex].rolloutPercentage,
      user: {
        id: req.user._id,
        name: `${req.user.firstName} ${req.user.lastName}`
      }
    });

    res.json({
      message: 'Feature flag updated successfully',
      environment: featureFlag.environments[envIndex]
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/feature-flags/evaluate:
 *   get:
 *     summary: Evaluate feature flags (SDK endpoint)
 *     tags: [Feature Flags]
 *     security:
 *       - apiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: environment
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *       - in: query
 *         name: sessionId
 *         schema:
 *           type: string
 *       - in: query
 *         name: key
 *         schema:
 *           type: string
 *           description: Specific flag key to evaluate
 *     responses:
 *       200:
 *         description: Feature flags evaluated successfully
 */
router.get('/evaluate', validateApiKey, [
  query('environment').isString().isLength({ min: 1 }),
  query('userId').optional().isString(),
  query('sessionId').optional().isString(),
  query('key').optional().isString()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { environment, userId, sessionId, key, ...context } = req.query;
    const project = req.project;

    // Check if API key has read permissions
    if (!req.apiKey.permissions.includes('read')) {
      return res.status(403).json({
        error: 'API key does not have read permissions',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Check if environment matches API key environment or API key has access to all environments
    if (req.apiKey.environment !== environment && req.apiKey.environment !== '*') {
      return res.status(403).json({
        error: 'API key does not have access to this environment',
        code: 'ENVIRONMENT_ACCESS_DENIED'
      });
    }

    const evaluationContext = {
      userId,
      sessionId,
      ...context
    };

    let query = {
      project: project._id,
      status: 'active'
    };

    // If specific key requested, filter by key
    if (key) {
      query.key = key;
    }

    const featureFlags = await FeatureFlag.find(query);

    const evaluatedFlags = {};

    for (const flag of featureFlags) {
      const result = flag.evaluate(environment, evaluationContext);
      evaluatedFlags[flag.key] = result;

      // Update analytics (async, don't block response)
      setImmediate(() => {
        flag.incrementEvaluations().catch(console.error);
      });
    }

    res.json({
      flags: evaluatedFlags,
      environment,
      project: project.slug,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/feature-flags/{flagId}/rules:
 *   post:
 *     summary: Add rule to feature flag environment
 *     tags: [Feature Flags]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: flagId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - environment
 *               - rule
 *             properties:
 *               environment:
 *                 type: string
 *               rule:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   conditions:
 *                     type: array
 *                   percentage:
 *                     type: number
 *                   value:
 *                     type: object
 *     responses:
 *       200:
 *         description: Rule added successfully
 */
router.post('/:flagId/rules', [
  body('environment').isString(),
  body('rule').isObject(),
  body('rule.name').isString(),
  body('rule.conditions').isArray(),
  body('rule.percentage').optional().isInt({ min: 0, max: 100 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { environment, rule } = req.body;
    
    const featureFlag = await FeatureFlag.findById(req.params.flagId);
    if (!featureFlag) {
      return res.status(404).json({
        error: 'Feature flag not found',
        code: 'FLAG_NOT_FOUND'
      });
    }

    // Check access
    const hasAccess = req.user.hasOrganizationPermission(featureFlag.organization, 'member');
    if (!hasAccess) {
      return res.status(403).json({
        error: 'No access to this feature flag',
        code: 'NO_ACCESS'
      });
    }

    // Find environment
    const envIndex = featureFlag.environments.findIndex(env => env.name === environment);
    if (envIndex === -1) {
      return res.status(404).json({
        error: 'Environment not found',
        code: 'ENVIRONMENT_NOT_FOUND'
      });
    }

    // Add rule
    const newRule = {
      id: require('uuid').v4(),
      name: rule.name,
      conditions: rule.conditions,
      percentage: rule.percentage || 100,
      value: rule.value,
      isActive: true
    };

    featureFlag.environments[envIndex].rules.push(newRule);
    featureFlag.environments[envIndex].lastModified = new Date();
    featureFlag.environments[envIndex].lastModifiedBy = req.user._id;

    await featureFlag.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`project:${featureFlag.project}`).emit('featureFlag:ruleAdded', {
      flagId: featureFlag._id,
      environment,
      rule: newRule,
      user: {
        id: req.user._id,
        name: `${req.user.firstName} ${req.user.lastName}`
      }
    });

    res.json({
      message: 'Rule added successfully',
      rule: newRule
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;