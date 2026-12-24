import { AppError } from '../../../common/errors.js';
import { OwnerRepository } from '../repositories/owner.repository.js';
import type { OwnerDocumentModel } from '../models/owner.model.js';
import type { VerificationStatus } from '../types/owner.types.js';

export class OwnerService {
  constructor(private ownerRepo: OwnerRepository) {}

  async createProfile(userId: string, data: Partial<OwnerDocumentModel>): Promise<OwnerDocumentModel> {
    const existing = await this.ownerRepo.findByUserId(userId);
    if (existing) {
      throw new AppError(409, 'DUPLICATE_OWNER_PROFILE', 'Owner profile already exists for this user account');
    }
    return this.ownerRepo.create({
      ...data,
      userId: userId as any,
      verificationStatus: 'draft',
      accountStatus: 'active'
    });
  }

  async getProfile(userId: string): Promise<OwnerDocumentModel> {
    const owner = await this.ownerRepo.findByUserId(userId);
    if (!owner) {
      throw new AppError(404, 'OWNER_PROFILE_NOT_FOUND', 'Owner profile not found');
    }
    return owner;
  }

  async updateProfile(userId: string, data: Partial<OwnerDocumentModel>): Promise<OwnerDocumentModel> {
    const owner = await this.ownerRepo.findByUserId(userId);
    if (!owner) {
      throw new AppError(404, 'OWNER_PROFILE_NOT_FOUND', 'Owner profile not found');
    }
    if (owner.verificationStatus === 'verified') {
      throw new AppError(400, 'PROFILE_LOCKED', 'Verified owner profiles cannot be modified directly; please contact support');
    }
    const updated = await this.ownerRepo.updateByUserId(userId, data);
    if (!updated) {
      throw new AppError(404, 'OWNER_PROFILE_NOT_FOUND', 'Owner profile not found');
    }
    return updated;
  }

  async submitVerification(userId: string): Promise<OwnerDocumentModel> {
    const owner = await this.ownerRepo.findByUserId(userId);
    if (!owner) {
      throw new AppError(404, 'OWNER_PROFILE_NOT_FOUND', 'Owner profile not found');
    }
    if (owner.verificationStatus === 'verified' || owner.verificationStatus === 'pending') {
      throw new AppError(400, 'INVALID_VERIFICATION_STATE', `Profile is already ${owner.verificationStatus}`);
    }
    const updated = await this.ownerRepo.updateVerificationStatus(userId, 'pending');
    if (!updated) {
      throw new AppError(404, 'OWNER_PROFILE_NOT_FOUND', 'Owner profile not found');
    }
    return updated;
  }

  async getVerificationStatus(userId: string): Promise<{ verificationStatus: VerificationStatus }> {
    const owner = await this.ownerRepo.findByUserId(userId);
    if (!owner) {
      throw new AppError(404, 'OWNER_PROFILE_NOT_FOUND', 'Owner profile not found');
    }
    return { verificationStatus: owner.verificationStatus };
  }
}
