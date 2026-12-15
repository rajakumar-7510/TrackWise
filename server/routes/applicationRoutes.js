import express from 'express';
import {
  getHealth,
  getApplications,
  getApplicationStats,
  createApplication,
  updateApplication,
  deleteApplication,
} from '../controllers/applicationController.js';

const router = express.Router();

router.get('/health', getHealth);
router.get('/applications/stats', getApplicationStats);
router.get('/applications', getApplications);
router.post('/applications', createApplication);
router.patch('/applications/:id', updateApplication);
router.delete('/applications/:id', deleteApplication);

export default router;
