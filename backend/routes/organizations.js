const express = require('express');
const { body, validationResult } = require('express-validator');
const Organization = require('../models/Organization');
const User = require('../models/User');
const { requireOrganizationAccess } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/organizations:
 *   get:
 *     summary: Get user's organizations
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 */
router.get('/', async (req, res, next) => {
  try {
    const organizations = await Organization.find({
      'members.user': req.user._id,
      isActive: true
    }).populate('owner', 'firstName lastName email');

    res.json({
      organizations: organizations.map(org => ({
        id: org._id,
        name: org.name,
        slug: org.slug,
        description: org.description,
        owner: org.owner,
        role: org.getUserRole(req.user._id),
        memberCount: org.members.length,
        subscription: org.subscription,
        createdAt: org.createdAt
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/organizations:
 *   post:
 *     summary: Create new organization
 *     tags: [Organizations]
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Organization created successfully
 */
router.post('/', [
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isLength({ max: 500 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, description } = req.body;

    // Generate unique slug
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug;
    let counter = 1;
    
    while (await Organization.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const organization = new Organization({
      name,
      slug,
      description,
      owner: req.user._id,
      members: [{
        user: req.user._id,
        role: 'admin',
        joinedAt: new Date()
      }]
    });

    await organization.save();

    // Add organization to user
    req.user.organizations.push({
      organizationId: organization._id,
      role: 'admin'
    });
    await req.user.save();

    res.status(201).json({
      message: 'Organization created successfully',
      organization: {
        id: organization._id,
        name: organization.name,
        slug: organization.slug,
        description: organization.description,
        role: 'admin',
        subscription: organization.subscription
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/organizations/{organizationId}:
 *   get:
 *     summary: Get organization details
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organization details retrieved successfully
 */
router.get('/:organizationId', requireOrganizationAccess('member'), async (req, res, next) => {
  try {
    const organization = await Organization.findById(req.params.organizationId)
      .populate('owner', 'firstName lastName email')
      .populate('members.user', 'firstName lastName email')
      .populate('members.invitedBy', 'firstName lastName email');

    if (!organization) {
      return res.status(404).json({
        error: 'Organization not found',
        code: 'ORGANIZATION_NOT_FOUND'
      });
    }

    res.json({
      organization: {
        id: organization._id,
        name: organization.name,
        slug: organization.slug,
        description: organization.description,
        owner: organization.owner,
        members: organization.members.map(member => ({
          user: member.user,
          role: member.role,
          joinedAt: member.joinedAt,
          invitedBy: member.invitedBy
        })),
        settings: organization.settings,
        subscription: organization.subscription,
        createdAt: organization.createdAt,
        updatedAt: organization.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/organizations/{organizationId}:
 *   put:
 *     summary: Update organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               settings:
 *                 type: object
 *     responses:
 *       200:
 *         description: Organization updated successfully
 */
router.put('/:organizationId', requireOrganizationAccess('admin'), [
  body('name').optional().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isLength({ max: 500 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, description, settings } = req.body;
    const organization = await Organization.findById(req.params.organizationId);

    if (!organization) {
      return res.status(404).json({
        error: 'Organization not found',
        code: 'ORGANIZATION_NOT_FOUND'
      });
    }

    // Update fields
    if (name) organization.name = name;
    if (description !== undefined) organization.description = description;
    if (settings) {
      organization.settings = { ...organization.settings, ...settings };
    }

    await organization.save();

    res.json({
      message: 'Organization updated successfully',
      organization: {
        id: organization._id,
        name: organization.name,
        slug: organization.slug,
        description: organization.description,
        settings: organization.settings
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/organizations/{organizationId}/invite:
 *   post:
 *     summary: Invite user to organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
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
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               role:
 *                 type: string
 *                 enum: [member, admin, viewer]
 *     responses:
 *       200:
 *         description: User invited successfully
 */
router.post('/:organizationId/invite', requireOrganizationAccess('admin'), [
  body('email').isEmail().normalizeEmail(),
  body('role').optional().isIn(['member', 'admin', 'viewer'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, role = 'member' } = req.body;
    const organization = await Organization.findById(req.params.organizationId);

    // Find user by email
    const invitedUser = await User.findOne({ email, isActive: true });
    if (!invitedUser) {
      return res.status(404).json({
        error: 'User not found with this email',
        code: 'USER_NOT_FOUND'
      });
    }

    // Check if user is already a member
    if (organization.isMember(invitedUser._id)) {
      return res.status(400).json({
        error: 'User is already a member of this organization',
        code: 'ALREADY_MEMBER'
      });
    }

    // Add user to organization
    organization.members.push({
      user: invitedUser._id,
      role,
      invitedBy: req.user._id,
      joinedAt: new Date()
    });
    await organization.save();

    // Add organization to user
    invitedUser.organizations.push({
      organizationId: organization._id,
      role
    });
    await invitedUser.save();

    res.json({
      message: 'User invited successfully',
      member: {
        user: {
          id: invitedUser._id,
          email: invitedUser.email,
          firstName: invitedUser.firstName,
          lastName: invitedUser.lastName
        },
        role
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;