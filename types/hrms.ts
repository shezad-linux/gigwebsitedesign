export type HrmsVerificationStatus =
  | "Pending"
  | "Under Review"
  | "Approved"
  | "Rejected"
  | "Revoked";

export type HrmsEmploymentType =
  | "Full-Time"
  | "Part-Time"
  | "Contract"
  | "Internship";

export type HrmsEmploymentStatus =
  | "Active"
  | "On Leave"
  | "Separated"
  | "Resigned"
  | "Terminated";

export type HrmsDocumentType =
  | "Offer Letter"
  | "Appointment Letter"
  | "Experience Letter"
  | "Payslip Reference"
  | "HR Approval Memo"
  | "ID Verification";

export type HrmsDocumentValidationStatus = "Pending" | "Validated" | "Rejected";

export interface HrmsEmployeeRecord {
  id: string;
  employeeId: string;
  fullName: string;
  designation: string;
  department: string;
  workLocation: string;
  employmentType: HrmsEmploymentType;
  employmentStatus: HrmsEmploymentStatus;
  legalEntity: string;
  reportedDateOfJoining: string; // YYYY-MM-DD
  verificationStatus: HrmsVerificationStatus;
  documentValidated: boolean;
  hrApprovedBy: string | null;
  hrApprovedAt: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Strictly segregated confidential record (HR Admin only).
 * Never included in public or third-party verifier responses.
 */
export interface HrmsEmployeeConfidentialRecord {
  employeeRecordId: string;
  panMasked?: string;
  bankAccountMasked?: string;
  ctcAnnual?: number;
  currency: string;
  updatedAt: string;
}

export interface HrmsOfferLetterRecord {
  id: string;
  offerReferenceNumber: string;
  employeeId?: string | null;
  candidateName: string;
  designation: string;
  department: string;
  workLocation: string;
  employmentType: HrmsEmploymentType;
  legalEntity: string;
  proposedDateOfJoining: string; // YYYY-MM-DD
  issuanceDate: string; // YYYY-MM-DD
  documentHash: string;
  documentValidated: boolean;
  verificationStatus: HrmsVerificationStatus;
  hrApprovedBy: string | null;
  hrApprovedAt: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HrmsEmploymentDocument {
  id: string;
  targetType: "employee" | "offer_letter";
  targetId: string;
  documentType: HrmsDocumentType;
  documentReference: string;
  sha256Checksum: string;
  validationStatus: HrmsDocumentValidationStatus;
  validatedBy: string | null;
  validatedAt: string | null;
  notes?: string;
  createdAt: string;
}

export interface HrmsAuthorizedVerifier {
  id: string;
  organizationName: string;
  verifierEmail: string;
  tokenHash: string;
  tokenPrefix: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  revokedAt?: string | null;
}

export interface HrmsVerificationConsent {
  id: string;
  targetType: "employee" | "offer_letter";
  targetIdentifier: string;
  verifierName: string;
  verifierEmail: string;
  verifierOrganization: string;
  consentConfirmed: boolean;
  consentReference: string;
  createdAt: string;
}

export type HrmsAuditEventType =
  | "EMPLOYEE_ONBOARDED"
  | "OFFER_LETTER_REGISTERED"
  | "DOCUMENT_ADDED"
  | "DOCUMENT_VALIDATED"
  | "HR_APPROVAL_UPDATED"
  | "VERIFIER_TOKEN_CREATED"
  | "VERIFIER_TOKEN_REVOKED"
  | "VERIFIER_SEARCH_EMPLOYEE"
  | "VERIFIER_SEARCH_OFFER_LETTER"
  | "ACCESS_DENIED"
  | "RATE_LIMIT_EXCEEDED";

export interface HrmsAuditLog {
  id: string;
  eventType: HrmsAuditEventType;
  targetType: "employee" | "offer_letter" | "verifier" | "system";
  targetIdentifier: string;
  actorRole: string;
  actorIdentifier: string;
  consentConfirmed: boolean;
  outcome: "Success" | "Denied" | "Not Found" | "Validation Failed" | "Rate Limited";
  ipAddress: string;
  details: Record<string, unknown>;
  createdAt: string;
}

/**
 * Sanitized public/verifier projection.
 * Explicitly excludes salary, CTC, PAN, bank details, and internal notes.
 */
export interface ApprovedEmployeeVerificationView {
  verificationType: "employee";
  verificationStatus: "Verified";
  employeeId: string;
  fullName: string;
  designation: string;
  department: string;
  workLocation: string;
  employmentType: HrmsEmploymentType;
  employmentStatus: HrmsEmploymentStatus;
  legalEntity: string;
  dateOfJoining: string;
  hrApprovedAt: string;
  recordCreatedAt: string;
  verifiedAt: string;
  confidentialFieldsExcluded: true;
}

export interface ApprovedOfferVerificationView {
  verificationType: "offer_letter";
  verificationStatus: "Verified";
  offerReferenceNumber: string;
  employeeId?: string | null;
  candidateName: string;
  designation: string;
  department: string;
  workLocation: string;
  employmentType: HrmsEmploymentType;
  legalEntity: string;
  proposedDateOfJoining: string;
  issuanceDate: string;
  documentHashPreview: string;
  hrApprovedAt: string;
  recordCreatedAt: string;
  verifiedAt: string;
  confidentialFieldsExcluded: true;
}
