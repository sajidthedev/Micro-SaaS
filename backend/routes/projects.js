const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const { requireOrganizationAccess, requireProjectAccess } = require('../middleware/auth');
const { generateApiKey } = require('../utils/jwt');

const router = express.Router();

/**
 * @swagger
 * /api/projects:
 *   get:
 *     summary: Get projects for an organization
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Projects retrieved successfully
 */
router.get('/', async (req, res, next) => {
  try {
    const { organizationId } = req.query;

    if (!organizationId) {
      return res.status(400).json({
        error: 'Organization ID required',
        code: 'ORGANIZATION_ID_REQUIRED'
      });
    }

    // Check organization access
    const hasAccess = req.user.hasOrganizationPermission(organizationId, 'member');
    if (!hasAccess) {
      return res.status(403).json({
        error: 'No access to this organization',
        code: 'NO_ORGANIZATION_ACCESS'
      });
    }

    const projects = await Project.find({
      organization: organizationId,
      isActive: true
    }).populate('members.user', 'firstName lastName email');

    res.json({
      projects: projects.map(project => ({
        id: project._id,
        name: project.name,
        slug: project.slug,
        description: project.description,
        environments: project.environments.filter(env => env.isActive),
        memberCount: project.members.length,
        role: project.getUserRole ? project.getUserRole(req.user._id) : 'member',
        createdAt: project.createdAt,
        updatedAt: project.updatedAt
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/projects:
 *   post:
 *     summary: Create new project
 *     tags: [Projects]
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
 *               - organizationId
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               organizationId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Project created successfully
 */
router.post('/', requireOrganizationAccess('member'), [
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isLength({ max: 500 }),
  body('organizationId').isMongoId()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, description, organizationId } = req.body;

    // Generate unique slug within organization
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug;
    let counter = 1;
    
    while (await Project.findOne({ organization: organizationId, slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Create default environments
    const defaultEnvironments = [
      {
        name: 'development',
        key: generateApiKey(slug, 'development'),
        color: '#4CAF50'
      },
      {
        name: 'production',
        key: generateApiKey(slug, 'production'),
        color: '#F44336'
      }
    ];

    const project = new Project({
      name,
      slug,
      description,
      organization: organizationId,
      environments: defaultEnvironments,
      members: [{
        user: req.user._id,
        role: 'admin',
        permissions: {
          canCreateFlags: true,
          canDeleteFlags: true,
          canManageEnvironments: true,
          environments: ['development', 'production']
        }
      }]
    });

    // Generate API keys for environments
    project.apiKeys = defaultEnvironments.map(env => ({
      name: `${env.name} API Key`,
      key: env.key,
      environment: env.name,
      permissions: ['read'],
      createdBy: req.user._id
    }));

    await project.save();

    res.status(201).json({
      message: 'Project created successfully',
      project: {
        id: project._id,
        name: project.name,
        slug: project.slug,
        description: project.description,
        environments: project.environments,
        apiKeys: project.apiKeys.map(key => ({
          name: key.name,
          key: key.key,
          environment: key.environment,
          permissions: key.permissions
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/projects/{projectId}:
 *   get:
 *     summary: Get project details
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project details retrieved successfully
 */
router.get('/:projectId', requireProjectAccess(), async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId)
      .populate('members.user', 'firstName lastName email')
      .populate('organization', 'name slug');

    res.json({
      project: {
        id: project._id,
        name: project.name,
        slug: project.slug,
        description: project.description,
        organization: project.organization,
        environments: project.environments.filter(env => env.isActive),
        members: project.members.map(member => ({
          user: member.user,
          role: member.role,
          permissions: member.permissions,
          addedAt: member.addedAt
        })),
        apiKeys: project.apiKeys
          .filter(key => key.isActive)
          .map(key => ({
            name: key.name,
            key: key.key,
            environment: key.environment,
            permissions: key.permissions,
            lastUsed: key.lastUsed,
            createdAt: key.createdAt
          })),
        settings: project.settings,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/projects/{projectId}/environments:
 *   post:
 *     summary: Add environment to project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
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
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               color:
 *                 type: string
 *     responses:
 *       201:
 *         description: Environment added successfully
 */
router.post('/:projectId/environments', requireProjectAccess('canManageEnvironments'), [
  body('name').trim().isLength({ min: 1, max: 50 }).matches(/^[a-zA-Z0-9_-]+$/),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/)
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, color = '#2196F3' } = req.body;
    const project = req.project;

    // Check if environment already exists
    if (project.environments.some(env => env.name === name)) {
      return res.status(400).json({
        error: 'Environment already exists',
        code: 'ENVIRONMENT_EXISTS'
      });
    }

    const environment = {
      name,
      key: generateApiKey(project.slug, name),
      color
    };

    project.environments.push(environment);

    // Create API key for new environment
    project.apiKeys.push({
      name: `${name} API Key`,
      key: environment.key,
      environment: name,
      permissions: ['read'],
      createdBy: req.user._id
    });

    await project.save();

    res.status(201).json({
      message: 'Environment added successfully',
      environment: {
        name: environment.name,
        key: environment.key,
        color: environment.color
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;