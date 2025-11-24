const mongoose = require('mongoose');

const featureFlagSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  key: {
    type: String,
    required: true,
    trim: true,
    match: /^[a-zA-Z0-9_-]+$/
  },
  description: {
    type: String,
    maxlength: 500
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  type: {
    type: String,
    enum: ['boolean', 'string', 'number', 'json'],
    default: 'boolean'
  },
  defaultValue: {
    type: mongoose.Schema.Types.Mixed,
    default: false
  },
  environments: [{
    name: {
      type: String,
      required: true
    },
    enabled: {
      type: Boolean,
      default: false
    },
    value: {
      type: mongoose.Schema.Types.Mixed
    },
    rules: [{
      id: {
        type: String,
        default: () => require('uuid').v4()
      },
      name: String,
      conditions: [{
        attribute: String, // user_id, email, country, etc.
        operator: {
          type: String,
          enum: ['equals', 'not_equals', 'contains', 'not_contains', 'starts_with', 'ends_with', 'in', 'not_in', 'greater_than', 'less_than', 'regex']
        },
        value: mongoose.Schema.Types.Mixed
      }],
      percentage: {
        type: Number,
        min: 0,
        max: 100,
        default: 100
      },
      value: mongoose.Schema.Types.Mixed,
      isActive: {
        type: Boolean,
        default: true
      }
    }],
    rolloutPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    lastModified: {
      type: Date,
      default: Date.now
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  tags: [String],
  category: {
    type: String,
    enum: ['release', 'experiment', 'operational', 'permission'],
    default: 'release'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  analytics: {
    evaluations: {
      type: Number,
      default: 0
    },
    lastEvaluated: Date
  },
  approvals: [{
    environment: String,
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    },
    approvedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    changes: mongoose.Schema.Types.Mixed
  }]
}, {
  timestamps: true
});

// Compound index for project + key uniqueness
featureFlagSchema.index({ project: 1, key: 1 }, { unique: true });

// Index for efficient queries
featureFlagSchema.index({ organization: 1, status: 1 });
featureFlagSchema.index({ project: 1, status: 1 });
featureFlagSchema.index({ createdBy: 1 });

// Evaluate feature flag for a given environment and context
featureFlagSchema.methods.evaluate = function(environment, context = {}) {
  const env = this.environments.find(e => e.name === environment);
  
  if (!env || !env.enabled) {
    return {
      enabled: false,
      value: this.defaultValue,
      reason: env ? 'flag_disabled' : 'environment_not_found'
    };
  }

  // Check rollout percentage first
  if (env.rolloutPercentage < 100) {
    const hash = require('crypto')
      .createHash('md5')
      .update(`${this.key}:${context.userId || context.sessionId || 'anonymous'}`)
      .digest('hex');
    
    const bucket = parseInt(hash.substr(0, 8), 16) % 100;
    
    if (bucket >= env.rolloutPercentage) {
      return {
        enabled: false,
        value: this.defaultValue,
        reason: 'rollout_percentage'
      };
    }
  }

  // Evaluate rules
  for (const rule of env.rules || []) {
    if (!rule.isActive) continue;
    
    let allConditionsMet = true;
    
    for (const condition of rule.conditions || []) {
      const contextValue = context[condition.attribute];
      const conditionValue = condition.value;
      
      let conditionMet = false;
      
      switch (condition.operator) {
        case 'equals':
          conditionMet = contextValue === conditionValue;
          break;
        case 'not_equals':
          conditionMet = contextValue !== conditionValue;
          break;
        case 'contains':
          conditionMet = String(contextValue).includes(String(conditionValue));
          break;
        case 'not_contains':
          conditionMet = !String(contextValue).includes(String(conditionValue));
          break;
        case 'starts_with':
          conditionMet = String(contextValue).startsWith(String(conditionValue));
          break;
        case 'ends_with':
          conditionMet = String(contextValue).endsWith(String(conditionValue));
          break;
        case 'in':
          conditionMet = Array.isArray(conditionValue) && conditionValue.includes(contextValue);
          break;
        case 'not_in':
          conditionMet = Array.isArray(conditionValue) && !conditionValue.includes(contextValue);
          break;
        case 'greater_than':
          conditionMet = Number(contextValue) > Number(conditionValue);
          break;
        case 'less_than':
          conditionMet = Number(contextValue) < Number(conditionValue);
          break;
        case 'regex':
          try {
            const regex = new RegExp(conditionValue);
            conditionMet = regex.test(String(contextValue));
          } catch (e) {
            conditionMet = false;
          }
          break;
        default:
          conditionMet = false;
      }
      
      if (!conditionMet) {
        allConditionsMet = false;
        break;
      }
    }
    
    if (allConditionsMet) {
      // Check rule percentage
      if (rule.percentage < 100) {
        const hash = require('crypto')
          .createHash('md5')
          .update(`${this.key}:${rule.id}:${context.userId || context.sessionId || 'anonymous'}`)
          .digest('hex');
        
        const bucket = parseInt(hash.substr(0, 8), 16) % 100;
        
        if (bucket >= rule.percentage) {
          continue; // Skip this rule
        }
      }
      
      return {
        enabled: true,
        value: rule.value !== undefined ? rule.value : env.value,
        reason: 'rule_match',
        rule: rule.name || rule.id
      };
    }
  }

  return {
    enabled: env.enabled,
    value: env.value !== undefined ? env.value : this.defaultValue,
    reason: 'default'
  };
};

// Update analytics
featureFlagSchema.methods.incrementEvaluations = function() {
  this.analytics.evaluations += 1;
  this.analytics.lastEvaluated = new Date();
  return this.save();
};

module.exports = mongoose.model('FeatureFlag', featureFlagSchema);