const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const { userAuth } = require('../middlewares/Auth');
const { extractTextFromPdf, PdfParseError } = require('../utils/pdfParser');
const { GeminiServiceError } = require('../utils/geminiClient');
const {
  analyzeResumeVsJob,
  generateResumeImprovements
} = require('../utils/jobMatchAnalyzer');
const JobMatch = require('../models/jobMatch');

const jobMatchRouter = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10 MB limit
  },
  fileFilter: (req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname && file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdfMime || isPdfExt) {
      cb(null, true);
    } else {
      cb(new PdfParseError('Only PDF files are allowed.', 400));
    }
  }
});

function handleUploadMiddleware(req, res, next) {
  upload.single('pdf')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          error: 'PDF file is too large. Maximum allowed size is 10 MB.'
        });
      }
      return res.status(400).json({
        success: false,
        error: `Upload error: ${err.message}`
      });
    }
    return res.status(err.statusCode || 400).json({
      success: false,
      error: err.message || 'Invalid uploaded file.'
    });
  });
}

function formatMatchResponse(doc) {
  return {
    success: true,
    matchId: doc._id,
    resumeFileName: doc.resumeFileName,
    jobTitle: doc.jobTitle,
    companyName: doc.companyName,
    jobDescription: doc.jobDescription,
    overallMatchScore: doc.overallMatchScore,
    scoreCalculation: doc.scoreCalculation,
    categoryScores: doc.categoryScores,
    matchingSkills: doc.matchingSkills || [],
    missingSkills: doc.missingSkills || [],
    needsVerification: doc.needsVerification || [],
    experienceAnalysis: doc.experienceAnalysis || {},
    projectRelevance: doc.projectRelevance || {},
    educationAnalysis: doc.educationAnalysis || {},
    keywordAnalysis: doc.keywordAnalysis || {},
    improvementSuggestions: doc.improvementSuggestions || [],
    resumeImprovements: doc.resumeImprovements || null,
    createdAt: doc.createdAt
  };
}

/**
 * POST /api/job-match/analyze
 * Uploads a resume PDF and job description, extracts text via shared parser,
 * runs evidence-based Gemini + deterministic weighted scoring, and persists history.
 */
jobMatchRouter.post('/api/job-match/analyze', userAuth, handleUploadMiddleware, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a resume PDF file.'
      });
    }

    const rawJd = typeof req.body?.jobDescription === 'string' ? req.body.jobDescription.trim() : '';
    if (!rawJd) {
      return res.status(400).json({
        success: false,
        error: 'Job Description cannot be empty.'
      });
    }
    if (rawJd.length < 30) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a more detailed Job Description (at least 30 characters).'
      });
    }
    if (rawJd.length > 25000) {
      return res.status(400).json({
        success: false,
        error: 'Job Description is too long (maximum 25,000 characters).'
      });
    }

    const jobTitle = typeof req.body?.jobTitle === 'string' ? req.body.jobTitle.trim() : '';
    const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim() : '';

    const { cleanedText } = await extractTextFromPdf(req.file.buffer);

    if (cleanedText.length < 30) {
      return res.status(400).json({
        success: false,
        error: 'The uploaded PDF has too little readable text to analyze as a resume.'
      });
    }

    const analysisResult = await analyzeResumeVsJob({
      resumeText: cleanedText,
      jobDescription: rawJd,
      jobTitle,
      companyName
    });

    const savedMatch = await JobMatch.create({
      userId: req.user._id,
      resumeFileName: req.file.originalname || 'resume.pdf',
      resumeText: cleanedText,
      jobTitle: analysisResult.jobTitle,
      companyName: analysisResult.companyName,
      jobDescription: rawJd,
      overallMatchScore: analysisResult.overallMatchScore,
      scoreCalculation: analysisResult.scoreCalculation,
      categoryScores: analysisResult.categoryScores,
      matchingSkills: analysisResult.matchingSkills,
      missingSkills: analysisResult.missingSkills,
      needsVerification: analysisResult.needsVerification,
      experienceAnalysis: analysisResult.experienceAnalysis,
      projectRelevance: analysisResult.projectRelevance,
      educationAnalysis: analysisResult.educationAnalysis,
      keywordAnalysis: analysisResult.keywordAnalysis,
      improvementSuggestions: analysisResult.improvementSuggestions
    });

    return res.status(201).json(formatMatchResponse(savedMatch));
  } catch (err) {
    console.error('Job Match Analyze Error:', err);
    if (err instanceof PdfParseError || err instanceof GeminiServiceError) {
      return res.status(err.statusCode).json({
        success: false,
        error: err.message
      });
    }
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to analyze job match.'
    });
  }
});

/**
 * GET /api/job-match/history
 * Returns saved job match history for the authenticated user.
 */
jobMatchRouter.get('/api/job-match/history', userAuth, async (req, res) => {
  try {
    const history = await JobMatch.find({ userId: req.user._id })
      .select('-resumeText')
      .sort({ createdAt: -1 })
      .limit(20);

    return res.json({
      success: true,
      history: history.map(formatMatchResponse)
    });
  } catch (err) {
    console.error('Job Match History Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to load job match history.'
    });
  }
});

/**
 * GET /api/job-match/:id
 * Returns a specific saved job match analysis owned by the authenticated user.
 */
jobMatchRouter.get('/api/job-match/:id', userAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, error: 'Invalid job match ID.' });
    }

    const match = await JobMatch.findOne({ _id: id, userId: req.user._id }).select('-resumeText');
    if (!match) {
      return res.status(404).json({ success: false, error: 'Job match analysis not found.' });
    }

    return res.json(formatMatchResponse(match));
  } catch (err) {
    console.error('Get Job Match Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to load job match analysis.'
    });
  }
});

/**
 * POST /api/job-match/:id/improve
 * Generates truthful, reviewable resume improvements tailored to the target JD.
 */
jobMatchRouter.post('/api/job-match/:id/improve', userAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, error: 'Invalid job match ID.' });
    }

    const match = await JobMatch.findOne({ _id: id, userId: req.user._id });
    if (!match) {
      return res.status(404).json({ success: false, error: 'Job match analysis not found.' });
    }

    const forceRegenerate = Boolean(req.body?.regenerate);
    if (
      !forceRegenerate &&
      match.resumeImprovements &&
      (match.resumeImprovements.bulletImprovements?.length > 0 ||
        match.resumeImprovements.keywordRecommendations?.length > 0)
    ) {
      return res.json({
        success: true,
        improvements: match.resumeImprovements
      });
    }

    const improvements = await generateResumeImprovements({
      resumeText: match.resumeText,
      jobDescription: match.jobDescription,
      matchRecord: match
    });

    match.resumeImprovements = improvements;
    await match.save();

    return res.json({
      success: true,
      improvements: match.resumeImprovements
    });
  } catch (err) {
    console.error('Job Match Improve Error:', err);
    if (err instanceof GeminiServiceError) {
      return res.status(err.statusCode).json({
        success: false,
        error: err.message
      });
    }
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate resume improvement suggestions.'
    });
  }
});

/**
 * PATCH /api/job-match/:id/apply-suggestions
 * Persists which improvement suggestions the user reviewed and accepted.
 */
jobMatchRouter.patch('/api/job-match/:id/apply-suggestions', userAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, error: 'Invalid job match ID.' });
    }

    const appliedIds = Array.isArray(req.body?.appliedIds)
      ? req.body.appliedIds.map((item) => String(item)).filter(Boolean)
      : null;

    if (!appliedIds) {
      return res.status(400).json({
        success: false,
        error: 'appliedIds must be an array of suggestion IDs.'
      });
    }

    const match = await JobMatch.findOne({ _id: id, userId: req.user._id });
    if (!match) {
      return res.status(404).json({ success: false, error: 'Job match analysis not found.' });
    }

    if (!match.resumeImprovements) {
      return res.status(400).json({
        success: false,
        error: 'No generated improvement suggestions found to apply.'
      });
    }

    match.resumeImprovements.appliedIds = appliedIds;
    await match.save();

    return res.json({
      success: true,
      appliedIds: match.resumeImprovements.appliedIds,
      improvements: match.resumeImprovements
    });
  } catch (err) {
    console.error('Apply Suggestions Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to save applied suggestions.'
    });
  }
});

/**
 * DELETE /api/job-match/:id
 * Deletes a saved job match analysis owned by the authenticated user.
 */
jobMatchRouter.delete('/api/job-match/:id', userAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, error: 'Invalid job match ID.' });
    }

    const deleted = await JobMatch.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Job match analysis not found.' });
    }

    return res.json({ success: true, message: 'Job match deleted successfully.' });
  } catch (err) {
    console.error('Delete Job Match Error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete job match analysis.'
    });
  }
});

module.exports = { jobMatchRouter };
