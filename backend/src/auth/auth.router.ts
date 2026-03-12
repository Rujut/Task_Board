import { Router } from 'express';
import * as authController from './auth.controller';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();

// Public routes
router.post('/register', authController.register);
router.post('/login',    authController.login);
router.post('/refresh',  authController.refresh);
router.post('/logout',   authController.logout);

// Protected route — access token required
router.get('/me', requireAuth, authController.getMe);

export default router;