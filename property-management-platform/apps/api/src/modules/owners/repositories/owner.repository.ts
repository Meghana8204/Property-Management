import { OwnerModel, type OwnerDocumentModel } from '../models/owner.model.js';
import type { VerificationStatus } from '../types/owner.types.js';

export class OwnerRepository {
  async create(data: Partial<OwnerDocumentModel>): Promise<OwnerDocumentModel> {
    const owner = await OwnerModel.create(data);
    return owner;
  }

  async findByUserId(userId: string): Promise<OwnerDocumentModel | null> {
    return OwnerModel.findOne({ userId }).lean().exec();
  }

  async findById(ownerId: string): Promise<OwnerDocumentModel | null> {
    return OwnerModel.findById(ownerId).lean().exec();
  }

  async updateByUserId(userId: string, update: Partial<OwnerDocumentModel>): Promise<OwnerDocumentModel | null> {
    return OwnerModel.findOneAndUpdate({ userId }, { $set: update }, { new: true }).lean().exec();
  }

  async updateVerificationStatus(userId: string, verificationStatus: VerificationStatus): Promise<OwnerDocumentModel | null> {
    return OwnerModel.findOneAndUpdate({ userId }, { $set: { verificationStatus } }, { new: true }).lean().exec();
  }
}
