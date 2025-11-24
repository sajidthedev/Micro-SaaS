const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  slug: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9-]+$/
  },
  description: {
    type: String,
    maxlength: 500
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  environments: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    key: {
      type: String,
      required: true,
      unique: true
    },
    color: {
      type: String,
      default: '#2196F3'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  apiKeys: [{
    name: {
      type: String,
      required: true
    },
    key: {
      type: String,
      required: true,
      unique: true
    },
    environment: {
      type: String,
      required: true
    },
    permissions: {
      type: [String],
      enum: ['read', 'write'],
      default: ['read']
    },
    lastUsed: Date,
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  settings: {
    requireApproval: {
      type: Boolean,
      default: false
    },
    allowedOrigins: [String],
    webhookUrl: String,
    slackWebhook: String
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
    permissions: {
      canCreateFlags: {
        type: Boolean,
        default: true
      },
      canDeleteFlags: {
        type: Boolean,
        default: false
      },
      canManageEnvironments: {
        type: Boolean,
        default: false
      },
      environments: [String] // Array of environment names they can access
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound index for organization + slug uniqueness
projectSchema.index({ organization: 1, slug: 1 }, { unique: true });

// Generate API key
projectSchema.methods.generateApiKey = function(environment, permissions = ['read']) {
  const crypto = require('crypto');
  const key = `ff_${this.slug}_${environment}_${crypto.randomBytes(16).toString('hex')}`;
  
  return {
    key,
    environment,
    permissions,
    isActive: true,
    createdAt: new Date()
  };
};

// Check if user has permission in project
projectSchema.methods.hasPermission = function(userId, permission) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  if (!member) return false;
  
  if (member.role === 'admin') return true;
  
  return member.permissions[permission] === true;
};

// Get environments user can access
projectSchema.methods.getUserEnvironments = function(userId) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  if (!member) return [];
  
  if (member.role === 'admin') {
    return this.environments.filter(env => env.isActive).map(env => env.name);
  }
  
  return member.permissions.environments || [];
};

module.exports = mongoose.model('Project', projectSchema);