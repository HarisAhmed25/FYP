const express = require('express');
const router = express.Router();
const { createPreInterviewSetup, getUserSetup, deletePreInterviewSetup } = require('../controllers/preInterviewController');
const { generateQuestions } = require('../controllers/aiController');
const authMiddleware = require('../middlewares/authMiddleware');

// All interview routes require authentication — userId will be taken from the token
router.post('/setup', authMiddleware, createPreInterviewSetup);
router.get('/setup', authMiddleware, getUserSetup);
router.delete('/setup/:id', authMiddleware, deletePreInterviewSetup);
// POST /api/interview/generate-questions -> generate interview questions using AI
router.post('/generate-questions', authMiddleware, generateQuestions);

module.exports = router;
