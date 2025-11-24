const express = require('express');
const User = require('../models/User');
const { requireOrganizationAccess } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 */
router.get('/profile', async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('organizations.organizationId', 'name slug')
      .select('-password -refreshTokens');

    res.json({
      user: user.toObject()
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/users/{organizationId}:
 *   get:
 *     summary: Get users in organization
 *     tags: [Users]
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
 *         description: Users retrieved successfully
 */
router.get('/:organizationId', requireOrganizationAccess('member'), async (req, res, next) => {
  try {
    const { organizationId } = req.params;

    const users = await User.find({
      'organizations.organizationId': organizationId,
      isActive: true
    }).select('firstName lastName email role organizations.$ createdAt lastLoginAt');

    const formattedUsers = users.map(user => ({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.organizations[0].role,
      joinedAt: user.organizations[0].joinedAt,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt
    }));

    res.json({
      users: formattedUsers
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;