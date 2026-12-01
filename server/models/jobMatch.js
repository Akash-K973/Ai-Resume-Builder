const mongoose = require('mongoose');

const categoryScoreSchema = new mongoose.Schema(
  {
    score: { type: Number, required: true, min: 0, max: 100 },
    weight: { type: Number, required: true },
    weightedScore: { type: Number, required: true },
    formula: { type: String, required: true },
    explanation: { type: String, required: true }
  },
  { _id: false }
);

const jobMatchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    resumeFileName: {
      type: String,
      required: true,
      trim: true
    },
    resumeText: {
      type: String,
      required: true
    },
    jobTitle: {
      type: String,
      default: 'Target Role',
      trim: true
    },
    companyName: {
      type: String,
      default: '',
      trim: true
    },
    jobDescription: {
      type: String,
      required: true
    },
    overallMatchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    scoreCalculation: {
      methodology: String,
      formula: String,
      totalWeightedScore: Number,
      breakdown: [String]
    },
    categoryScores: {
      technicalSkills: categoryScoreSchema,
      experience: categoryScoreSchema,
      projects: categoryScoreSchema,
      education: categoryScoreSchema,
      otherRequirements: categoryScoreSchema
    },
    matchingSkills: [
      {
        skill: String,
        category: String,
        importance: String,
        evidence: String
      }
    ],
    missingSkills: [
      {
        skill: String,
        category: String,
        importance: String,
        jdContext: String
      }
    ],
    needsVerification: [
      {
        requirement: String,
        category: String,
        reason: String,
        resumeEvidence: String,
        jdContext: String
      }
    ],
    experienceAnalysis: {
      summary: String,
      yearsRequired: Number,
      yearsEvidenced: Number,
      roleAlignment: String,
      relevantRoles: [
        {
          role: String,
          company: String,
          duration: String,
          relevance: String,
          alignmentReason: String
        }
      ],
      gaps: [String],
      explanation: String
    },
    projectRelevance: {
      summary: String,
      relevantProjects: [
        {
          title: String,
          relevanceLevel: String,
          matchedTechnologies: [String],
          explanation: String,
          supportingEvidence: String
        }
      ],
      gaps: [String]
    },
    educationAnalysis: {
      summary: String,
      requiredQualification: String,
      candidateQualification: String,
      matchStatus: String,
      explanation: String
    },
    keywordAnalysis: {
      matchedKeywords: [String],
      missingKeywords: [String],
      preferredMatched: [String],
      preferredMissing: [String],
      matchRate: Number
    },
    improvementSuggestions: [
      {
        priority: String,
        area: String,
        title: String,
        description: String,
        actionableStep: String
      }
    ],
    resumeImprovements: {
      generatedAt: Date,
      summarySuggestion: {
        original: String,
        improved: String,
        rationale: String
      },
      bulletImprovements: [
        {
          id: String,
          section: String,
          original: String,
          issue: String,
          improved: String,
          keywordsAdded: [String]
        }
      ],
      keywordRecommendations: [
        {
          id: String,
          keyword: String,
          whereToAdd: String,
          reason: String
        }
      ],
      missingSkillStrategies: [
        {
          id: String,
          missingSkill: String,
          honestSuggestion: String,
          existingContext: String
        }
      ],
      appliedIds: [String]
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('JobMatch', jobMatchSchema);
