import { z } from 'zod';

const individualDetailsSchema = z.strictObject({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  phone: z.string().min(5, 'Phone number is required').max(30)
});

const organizationDetailsSchema = z.strictObject({
  companyName: z.string().min(1, 'Company name is required').max(150),
  registrationNumber: z.string().min(1, 'Registration number is required').max(100),
  taxId: z.string().min(1, 'Tax ID is required').max(100),
  authorizedRepresentative: z.string().min(1, 'Authorized representative is required').max(150)
});

const addressSchema = z.strictObject({
  street: z.string().min(1, 'Street is required').max(200),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(100),
  postalCode: z.string().min(1, 'Postal code is required').max(20),
  country: z.string().min(1, 'Country is required').max(100)
});

export const createOwnerSchema = z.strictObject({
  ownerType: z.enum(['individual', 'organization']),
  individualDetails: individualDetailsSchema.optional(),
  organizationDetails: organizationDetailsSchema.optional(),
  address: addressSchema,
  country: z.string().min(1, 'Country is required').max(100)
}).refine(
  data => {
    if (data.ownerType === 'individual') {
      return !!data.individualDetails && !data.organizationDetails;
    }
    if (data.ownerType === 'organization') {
      return !!data.organizationDetails && !data.individualDetails;
    }
    return false;
  },
  {
    message: 'Either individualDetails or organizationDetails must match the selected ownerType',
    path: ['ownerType']
  }
);

export const updateOwnerSchema = z.strictObject({
  ownerType: z.enum(['individual', 'organization']).optional(),
  individualDetails: individualDetailsSchema.partial().optional(),
  organizationDetails: organizationDetailsSchema.partial().optional(),
  address: addressSchema.partial().optional(),
  country: z.string().min(1).max(100).optional()
});
