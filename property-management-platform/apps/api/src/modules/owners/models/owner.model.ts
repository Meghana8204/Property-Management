import { Schema, model, type Document } from 'mongoose';
import type { OwnerType, VerificationStatus, AccountStatus, IndividualDetails, OrganizationDetails, Address } from '../types/owner.types.js';

export interface OwnerDocumentModel extends Document {
  userId: Schema.Types.ObjectId;
  ownerType: OwnerType;
  individualDetails?: IndividualDetails;
  organizationDetails?: OrganizationDetails;
  address: Address;
  country: string;
  verificationStatus: VerificationStatus;
  accountStatus: AccountStatus;
  createdAt: Date;
  updatedAt: Date;
}

const individualSchema = new Schema<IndividualDetails>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 100 },
    lastName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 30 }
  },
  { _id: false }
);

const organizationSchema = new Schema<OrganizationDetails>(
  {
    companyName: { type: String, required: true, trim: true, maxlength: 150 },
    registrationNumber: { type: String, required: true, trim: true, maxlength: 100 },
    taxId: { type: String, required: true, trim: true, maxlength: 100 },
    authorizedRepresentative: { type: String, required: true, trim: true, maxlength: 150 }
  },
  { _id: false }
);

const addressSchema = new Schema<Address>(
  {
    street: { type: String, required: true, trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    postalCode: { type: String, required: true, trim: true, maxlength: 20 },
    country: { type: String, required: true, trim: true, maxlength: 100 }
  },
  { _id: false }
);

const ownerSchema = new Schema<OwnerDocumentModel>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    ownerType: {
      type: String,
      enum: ['individual', 'organization'],
      required: true
    },
    individualDetails: {
      type: individualSchema,
      required: function (this: OwnerDocumentModel) {
        return this.ownerType === 'individual';
      }
    },
    organizationDetails: {
      type: organizationSchema,
      required: function (this: OwnerDocumentModel) {
        return this.ownerType === 'organization';
      }
    },
    address: {
      type: addressSchema,
      required: true
    },
    country: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    verificationStatus: {
      type: String,
      enum: ['draft', 'pending', 'verified', 'rejected'],
      default: 'draft',
      required: true,
      index: true
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'pending'],
      default: 'active',
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'owners'
  }
);

export const OwnerModel = model<OwnerDocumentModel>('Owner', ownerSchema);
