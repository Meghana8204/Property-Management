export const PRIMARY_ROLES = ['Property Owner','Tenant / Applicant','Property Manager','Maintenance Vendor / Technician','Finance Executive','Customer Support','Super Admin'] as const;
export type PrimaryRole = typeof PRIMARY_ROLES[number];
export const PROPERTY_TYPES = ['residential','commercial'] as const;
export type PropertyType = typeof PROPERTY_TYPES[number];
export type Account = { id:string; email:string };
export type AuthResult = { accessToken:string; account:Account };
export type ApiSuccess<T> = { success:true; data:T; meta:{requestId:string} };
export type ApiError = { success:false; error:{code:string;message:string;fields?:{path:string;message:string}[]}; meta:{requestId:string} };
export type ApiResponse<T> = ApiSuccess<T>|ApiError;

export {MODULES} from './modules.js';
