import {Router} from 'express';
import * as authController from './auth.controller';
import {requireAuth} from '../middleware/requireAuth';

const router = Router();

// public routing
router.post('/register', authController.register);
router.post('/login',    authController.login);
router.post('/refresh',  authController.refresh);
router.post('/logout',   authController.logout);

// protected route ,access token required
router.get('/me', requireAuth, authController.getMe);

export default router;