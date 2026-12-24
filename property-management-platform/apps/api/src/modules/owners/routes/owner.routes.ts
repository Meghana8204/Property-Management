import { Router } from 'express';
import { OwnerController } from '../controllers/owner.controller.js';
import { requireOwnerRole } from '../policies/owner.policy.js';
import { authenticate } from '../../auth/middleware.js'; // Assuming authenticate middleware exists from auth module

export function ownerRouter(controller: OwnerController, authMiddleware: any): Router {
  const router = Router();

  // All owner routes require authentication
  router.use(authMiddleware);
  router.use(requireOwnerRole);

  router.post('/profile', controller.createProfile);
  router.get('/me', controller.getProfile);
  router.patch('/me', controller.updateProfile);
  router.post('/me/submit-verification', controller.submitVerification);
  router.get('/me/verification-status', controller.getVerificationStatus);

  return router;
}
