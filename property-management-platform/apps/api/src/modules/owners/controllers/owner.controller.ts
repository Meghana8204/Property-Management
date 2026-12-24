import type { Request, Response, NextFunction } from 'express';
import { OwnerService } from '../services/owner.service.js';
import { createOwnerSchema, updateOwnerSchema } from '../validators/owner.validator.js';

export class OwnerController {
  constructor(private ownerService: OwnerService) {}

  createProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.accountId;
      const validated = createOwnerSchema.parse(req.body);
      const owner = await this.ownerService.createProfile(userId, validated);
      return res.status(201).json({ success: true, data: owner, meta: { requestId: (req as any).id } });
    } catch (err) {
      return next(err);
    }
  };

  getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.accountId;
      const owner = await this.ownerService.getProfile(userId);
      return res.status(200).json({ success: true, data: owner, meta: { requestId: (req as any).id } });
    } catch (err) {
      return next(err);
    }
  };

  updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.accountId;
      const validated = updateOwnerSchema.parse(req.body);
      const owner = await this.ownerService.updateProfile(userId, validated);
      return res.status(200).json({ success: true, data: owner, meta: { requestId: (req as any).id } });
    } catch (err) {
      return next(err);
    }
  };

  submitVerification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.accountId;
      const owner = await this.ownerService.submitVerification(userId);
      return res.status(200).json({ success: true, data: owner, meta: { requestId: (req as any).id } });
    } catch (err) {
      return next(err);
    }
  };

  getVerificationStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.accountId;
      const status = await this.ownerService.getVerificationStatus(userId);
      return res.status(200).json({ success: true, data: status, meta: { requestId: (req as any).id } });
    } catch (err) {
      return next(err);
    }
  };
}
