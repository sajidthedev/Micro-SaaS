const express = require('express');
const router = express.Router();

/**
 * @swagger
 * /api/environments:
 *   get:
 *     summary: Get environments for a project
 *     tags: [Environments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Environments retrieved successfully
 */
router.get('/', (req, res) => {
  // This is handled in the projects routes
  res.status(200).json({
    message: 'Environment management is handled through project endpoints'
  });
});

module.exports = router;