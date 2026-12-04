import express from 'express';
import {
  analyzeJobMatch,
  generateCoverLetter,
  getMatchedJobs,
  searchJobs
} from '../controllers/jobController.js';
import {
  getSavedJobs,
  removeSavedJob,
  saveJob
} from '../controllers/savedJobController.js';
import { protect as authMiddleware } from '../middleware/auth.js';
import { generateCoverLetter as generateCoverLetterDraft } from '../services/coverLetterGenerator.js';
import { dispatchEmail } from '../services/gmailDispatcher.js';
import { buildResumePDF } from '../services/pdfGenerator.js';
import Resume from '../models/Resume.js';
import { User } from '../models/User.js';

const router = express.Router();

// GET /api/jobs/search - Public multi-country job search
router.get('/search', searchJobs);

// Saved jobs are scoped to the authenticated user
router.get('/saved', authMiddleware, getSavedJobs);
router.post('/save', authMiddleware, saveJob);
router.delete('/save/:jobId', authMiddleware, removeSavedJob);

// GET /api/jobs/match - Semantic job matching against user's resume
router.get('/match', authMiddleware, getMatchedJobs);

// POST /api/jobs/analyze-match - Analyze a job against the user's resume
router.post('/analyze-match', authMiddleware, analyzeJobMatch);

// POST /api/jobs/cover-letter - Generate a tailored cover letter using the user's resume
router.post('/cover-letter', authMiddleware, generateCoverLetter);

// POST /api/jobs/draft - Generate a cover letter draft using Gemini AI
router.post('/draft', authMiddleware, async (req, res) => {
  try {
    const { jobTitle, companyName, jobDescription } = req.body;

    if (!jobTitle || !companyName) {
      return res.status(400).json({ error: 'jobTitle and companyName are required.' });
    }

    const userId = req.user._id || req.user.uid;
    const resume = await Resume.findOne({ userId });

    if (!resume) {
      return res.status(404).json({ error: 'No resume found. Please build your resume first.' });
    }

    const draft = await generateCoverLetterDraft(
      resume.toObject(),
      jobTitle,
      companyName,
      jobDescription || `${jobTitle} role`
    );

    return res.json(draft);
  } catch (err) {
    console.error('[/draft] Error:', err.message);
    return res.status(500).json({ error: err.message || 'Failed to generate cover letter draft.' });
  }
});

// POST /api/jobs/dispatch - Send the application email via Gmail API
router.post('/dispatch', authMiddleware, async (req, res) => {
  try {
    const { applyEmail, subject, body } = req.body;

    // In this step, send the email without attachment to verify connection works
    await dispatchEmail(applyEmail, subject, body);

    res.json({ success: true, message: 'Email dispatched successfully' });
  } catch (error) {
    console.error('Dispatch Error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

export default router;
