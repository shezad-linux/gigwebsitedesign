import { z } from "zod";

export const hrmsEmployeeCreateSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .min(3, "Employee ID must be at least 3 characters")
    .max(40, "Employee ID must be at most 40 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Employee ID may only contain letters, numbers, hyphens, and underscores"),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  designation: z.string().trim().min(2, "Designation is required").max(120),
  department: z.string().trim().min(2, "Department is required").max(120),
  workLocation: z.string().trim().min(2, "Work location is required").max(150),
  employmentType: z
    .enum(["Full-Time", "Part-Time", "Contract", "Internship"])
    .default("Full-Time"),
  employmentStatus: z
    .enum(["Active", "On Leave", "Separated", "Resigned", "Terminated"])
    .default("Active"),
  legalEntity: z.string().trim().min(2, "Registered legal employing entity is required").max(180),
  reportedDateOfJoining: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Reported date of joining must be in YYYY-MM-DD format"),
  // Optional confidential details stored strictly in isolated table
  panMasked: z.string().trim().max(20).optional().or(z.literal("")),
  bankAccountMasked: z.string().trim().max(32).optional().or(z.literal("")),
  ctcAnnual: z.number().nonnegative().optional(),
});

export const hrmsOfferLetterCreateSchema = z.object({
  offerReferenceNumber: z
    .string()
    .trim()
    .min(4, "Offer reference number must be at least 4 characters")
    .max(60)
    .regex(/^[A-Za-z0-9/_-]+$/, "Invalid characters in offer reference number"),
  employeeId: z.string().trim().max(40).optional().or(z.literal("")),
  candidateName: z.string().trim().min(2, "Candidate name is required").max(120),
  designation: z.string().trim().min(2, "Designation is required").max(120),
  department: z.string().trim().min(2, "Department is required").max(120),
  workLocation: z.string().trim().min(2, "Work location is required").max(150),
  employmentType: z
    .enum(["Full-Time", "Part-Time", "Contract", "Internship"])
    .default("Full-Time"),
  legalEntity: z.string().trim().min(2, "Registered legal employing entity is required").max(180),
  proposedDateOfJoining: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Proposed date of joining must be in YYYY-MM-DD format"),
  issuanceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Issuance date must be in YYYY-MM-DD format"),
  documentContentSummary: z
    .string()
    .trim()
    .min(10, "Document summary or reference digest is required to compute checksum")
    .max(4000),
});

export const hrmsDocumentCreateSchema = z.object({
  targetType: z.enum(["employee", "offer_letter"]),
  targetId: z.string().min(1, "Target record ID is required"),
  documentType: z.enum([
    "Offer Letter",
    "Appointment Letter",
    "Experience Letter",
    "Payslip Reference",
    "HR Approval Memo",
    "ID Verification",
  ]),
  documentReference: z.string().trim().min(3, "Document reference number is required").max(120),
  documentDigestInput: z
    .string()
    .trim()
    .min(6, "Provide document content/metadata to hash")
    .max(4000),
  notes: z.string().trim().max(500).optional(),
});

export const hrmsDocumentValidateSchema = z.object({
  documentId: z.string().min(1),
  validationStatus: z.enum(["Validated", "Rejected"]),
  notes: z.string().trim().max(500).optional(),
});

export const hrmsApprovalSchema = z.object({
  targetId: z.string().min(1),
  verificationStatus: z.enum(["Under Review", "Approved", "Rejected", "Revoked"]),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const hrmsCreateVerifierSchema = z.object({
  organizationName: z.string().trim().min(2, "Organization name is required").max(150),
  verifierEmail: z.string().trim().email("Valid verifier email is required"),
});

export const hrmsVerificationSearchSchema = z.discriminatedUnion("targetType", [
  z.object({
    targetType: z.literal("employee"),
    identifier: z
      .string()
      .trim()
      .min(3, "Enter a valid Employee ID")
      .max(60),
    verifierName: z.string().trim().min(2, "Verifier full name is required").max(120),
    verifierEmail: z.string().trim().email("Valid verifier email is required"),
    verifierOrganization: z.string().trim().min(2, "Verifier organization is required").max(150),
    consentReference: z
      .string()
      .trim()
      .min(3, "Consent reference / authorization ID is required")
      .max(120),
    employeeConsent: z.literal(true, {
      errorMap: () => ({
        message: "Explicit employee/candidate consent is mandatory before performing verification.",
      }),
    }),
    verifierToken: z.string().trim().optional(),
  }),
  z.object({
    targetType: z.literal("offer_letter"),
    identifier: z
      .string()
      .trim()
      .min(3, "Enter a valid Employee ID or Offer Reference Number")
      .max(60),
    verifierName: z.string().trim().max(120).optional().default("Public Visitor"),
    verifierEmail: z.string().trim().email().optional().or(z.literal("")).default("visitor@public.lookup"),
    verifierOrganization: z.string().trim().max(150).optional().default("Public Offer Check"),
    consentReference: z.string().trim().max(120).optional().default("PUBLIC-OFFER-CHECK"),
    employeeConsent: z.boolean().optional().default(true),
    verifierToken: z.string().trim().optional(),
  }),
]);
