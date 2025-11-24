const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9-]+$/
  },
  description: {
    type: String,
    maxlength: 500
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['admin', 'member', 'viewer'],
      default: 'member'
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  settings: {
    allowPublicProjects: {
      type: Boolean,
      default: false
    },
    defaultEnvironments: [{
      name: String,
      color: String
    }],
    retentionDays: {
      type: Number,
      default: 90
    }
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free'
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'expired'],
      default: 'active'
    },
    limits: {
      projects: {
        type: Number,
        default: 3
      },
      featureFlags: {
        type: Number,
        default: 50
      },
      environments: {
        type: Number,
        default: 2
      },
      members: {
        type: Number,
        default: 5
      }
    },
    expiresAt: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Create default environments on organization creation
organizationSchema.pre('save', function(next) {
  if (this.isNew && (!this.settings.defaultEnvironments || this.settings.defaultEnvironments.length === 0)) {
    this.settings.defaultEnvironments = [
      { name: 'development', color: '#4CAF50' },
      { name: 'production', color: '#F44336' }
    ];
  }
  next();
});

// Check if user is member of organization
organizationSchema.methods.isMember = function(userId) {
  return this.members.some(member => member.user.toString() === userId.toString());
};

// Get user role in organization
organizationSchema.methods.getUserRole = function(userId) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  return member ? member.role : null;
};

// Check if organization has reached limits
organizationSchema.methods.hasReachedLimit = function(resource) {
  if (!this.subscription.limits[resource]) return false;
  // This would need to be implemented with actual counts
  return false;
};

module.exports = mongoose.model('Organization', organizationSchema);