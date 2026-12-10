import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  ApprovedEmployeeVerificationView,
  ApprovedOfferVerificationView,
  HrmsAuditEventType,
  HrmsAuditLog,
  HrmsAuthorizedVerifier,
  HrmsDocumentType,
  HrmsDocumentValidationStatus,
  HrmsEmployeeConfidentialRecord,
  HrmsEmployeeRecord,
  HrmsEmploymentDocument,
  HrmsEmploymentStatus,
  HrmsEmploymentType,
  HrmsOfferLetterRecord,
  HrmsVerificationConsent,
  HrmsVerificationStatus,
} from "@/types/hrms";
import { getAdminClient } from "@/lib/supabase/server";

export interface HrmsStoreState {
  employees: HrmsEmployeeRecord[];
  confidentialRecords: HrmsEmployeeConfidentialRecord[];
  offerLetters: HrmsOfferLetterRecord[];
  documents: HrmsEmploymentDocument[];
  verifiers: HrmsAuthorizedVerifier[];
  consents: HrmsVerificationConsent[];
  auditLogs: HrmsAuditLog[];
}

export class HrmsConflictError extends Error {
  status = 409;
  constructor(message: string) {
    super(message);
    this.name = "HrmsConflictError";
  }
}

export class HrmsValidationError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "HrmsValidationError";
  }
}

export class HrmsNotFoundError extends Error {
  status = 404;
  constructor(message: string) {
    super(message);
    this.name = "HrmsNotFoundError";
  }
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function getDefaultStorePath(): string {
  return (
    process.env.HRMS_STORE_PATH ||
    path.join(process.cwd(), ".hrms-data", "hrms-db.json")
  );
}

function emptyStore(): HrmsStoreState {
  return {
    employees: [],
    confidentialRecords: [],
    offerLetters: [],
    documents: [],
    verifiers: [],
    consents: [],
    auditLogs: [],
  };
}

function readLocalStore(storePath = getDefaultStorePath()): HrmsStoreState {
  try {
    if (!fs.existsSync(storePath)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(storePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<HrmsStoreState>;
    return {
      employees: Array.isArray(parsed.employees) ? parsed.employees : [],
      confidentialRecords: Array.isArray(parsed.confidentialRecords)
        ? parsed.confidentialRecords
        : [],
      offerLetters: Array.isArray(parsed.offerLetters) ? parsed.offerLetters : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      verifiers: Array.isArray(parsed.verifiers) ? parsed.verifiers : [],
      consents: Array.isArray(parsed.consents) ? parsed.consents : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch {
    return emptyStore();
  }
}

function writeLocalStore(
  state: HrmsStoreState,
  storePath = getDefaultStorePath()
): void {
  const dir = path.dirname(storePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmpPath, storePath);
}

function appendAuditEntry(
  state: HrmsStoreState,
  entry: Omit<HrmsAuditLog, "id" | "createdAt">
): HrmsAuditLog {
  const log: HrmsAuditLog = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...entry,
  };
  state.auditLogs.unshift(log);
  return log;
}

/**
 * Projects strictly non-confidential fields for verified employee lookups.
 * Salary, CTC, PAN, bank account details, and internal notes are never exposed.
 */
export function toApprovedEmployeeView(
  employee: HrmsEmployeeRecord,
  verifiedAt = new Date().toISOString()
): ApprovedEmployeeVerificationView {
  return {
    verificationType: "employee",
    verificationStatus: "Verified",
    employeeId: employee.employeeId,
    fullName: employee.fullName,
    designation: employee.designation,
    department: employee.department,
    workLocation: employee.workLocation,
    employmentType: employee.employmentType,
    employmentStatus: employee.employmentStatus,
    legalEntity: employee.legalEntity,
    dateOfJoining: employee.reportedDateOfJoining,
    hrApprovedAt: employee.hrApprovedAt || employee.updatedAt,
    recordCreatedAt: employee.createdAt,
    verifiedAt,
    confidentialFieldsExcluded: true,
  };
}

/**
 * Derives an approved offer view when an HR-approved employee record has an
 * explicitly Validated "Offer Letter" document in hrms_employment_documents.
 */
function toApprovedOfferFromEmployeeDoc(
  employee: HrmsEmployeeRecord,
  doc: HrmsEmploymentDocument,
  verifiedAt = new Date().toISOString()
): ApprovedOfferVerificationView {
  return {
    verificationType: "offer_letter",
    verificationStatus: "Verified",
    offerReferenceNumber: doc.documentReference,
    employeeId: employee.employeeId,
    candidateName: employee.fullName,
    designation: employee.designation,
    department: employee.department,
    workLocation: employee.workLocation,
    employmentType: employee.employmentType,
    legalEntity: employee.legalEntity,
    proposedDateOfJoining: employee.reportedDateOfJoining,
    issuanceDate: (doc.validatedAt || doc.createdAt).slice(0, 10),
    documentHashPreview: doc.sha256Checksum.slice(0, 16),
    hrApprovedAt: employee.hrApprovedAt || employee.updatedAt,
    recordCreatedAt: doc.createdAt,
    verifiedAt,
    confidentialFieldsExcluded: true,
  };
}

/**
 * Projects strictly non-confidential fields for verified offer letter lookups.
 */
export function toApprovedOfferView(
  offer: HrmsOfferLetterRecord,
  verifiedAt = new Date().toISOString()
): ApprovedOfferVerificationView {
  return {
    verificationType: "offer_letter",
    verificationStatus: "Verified",
    offerReferenceNumber: offer.offerReferenceNumber,
    employeeId: offer.employeeId || null,
    candidateName: offer.candidateName,
    designation: offer.designation,
    department: offer.department,
    workLocation: offer.workLocation,
    employmentType: offer.employmentType,
    legalEntity: offer.legalEntity,
    proposedDateOfJoining: offer.proposedDateOfJoining,
    issuanceDate: offer.issuanceDate,
    documentHashPreview: offer.documentHash.slice(0, 16),
    hrApprovedAt: offer.hrApprovedAt || offer.updatedAt,
    recordCreatedAt: offer.createdAt,
    verifiedAt,
    confidentialFieldsExcluded: true,
  };
}

async function shouldUseSupabase(): Promise<boolean> {
  if (process.env.HRMS_STORE_PATH) {
    return false;
  }
  const client = getAdminClient();
  if (!client) {
    return false;
  }
  try {
    const { error } = await client.from("hrms_employees").select("id").limit(1);
    if (error && (error.code === "42P01" || error.message.includes("does not exist"))) {
      return false;
    }
    return !error;
  } catch {
    return false;
  }
}

export async function listHrmsDashboardData(storePath?: string): Promise<{
  employees: HrmsEmployeeRecord[];
  offerLetters: HrmsOfferLetterRecord[];
  documents: HrmsEmploymentDocument[];
  verifiers: Omit<HrmsAuthorizedVerifier, "tokenHash">[];
  consents: HrmsVerificationConsent[];
  auditLogs: HrmsAuditLog[];
  backend: "supabase" | "local-json-db";
}> {
  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const [empRes, offRes, docRes, verRes, conRes, audRes] = await Promise.all([
      client.from("hrms_employees").select("*").order("created_at", { ascending: false }),
      client.from("hrms_offer_letters").select("*").order("created_at", { ascending: false }),
      client.from("hrms_employment_documents").select("*").order("created_at", { ascending: false }),
      client
        .from("hrms_authorized_verifiers")
        .select("id, organization_name, verifier_email, token_prefix, is_active, created_by, created_at, revoked_at")
        .order("created_at", { ascending: false }),
      client.from("hrms_verification_consents").select("*").order("created_at", { ascending: false }).limit(100),
      client.from("hrms_audit_logs").select("*").order("created_at", { ascending: false }).limit(200),
    ]);

    return {
      employees: (empRes.data || []).map(mapSupabaseEmployee),
      offerLetters: (offRes.data || []).map(mapSupabaseOffer),
      documents: (docRes.data || []).map(mapSupabaseDocument),
      verifiers: (verRes.data || []).map((v: any) => ({
        id: v.id,
        organizationName: v.organization_name,
        verifierEmail: v.verifier_email,
        tokenPrefix: v.token_prefix,
        isActive: v.is_active,
        createdBy: v.created_by,
        createdAt: v.created_at,
        revokedAt: v.revoked_at,
      })),
      consents: (conRes.data || []).map(mapSupabaseConsent),
      auditLogs: (audRes.data || []).map(mapSupabaseAudit),
      backend: "supabase",
    };
  }

  const state = readLocalStore(storePath);
  return {
    employees: state.employees,
    offerLetters: state.offerLetters,
    documents: state.documents,
    verifiers: state.verifiers.map(({ tokenHash: _ignored, ...rest }) => rest),
    consents: state.consents.slice(0, 100),
    auditLogs: state.auditLogs.slice(0, 200),
    backend: "local-json-db",
  };
}

export async function createEmployeeRecord(
  input: {
    employeeId: string;
    fullName: string;
    designation: string;
    department: string;
    workLocation: string;
    employmentType: HrmsEmploymentType;
    employmentStatus: HrmsEmploymentStatus;
    legalEntity: string;
    reportedDateOfJoining: string;
    panMasked?: string;
    bankAccountMasked?: string;
    ctcAnnual?: number;
  },
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<HrmsEmployeeRecord> {
  const normalizedEmpId = input.employeeId.trim();
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const { data: existing } = await client
      .from("hrms_employees")
      .select("id")
      .ilike("employee_id", normalizedEmpId)
      .maybeSingle();

    if (existing) {
      throw new HrmsConflictError(
        `Duplicate employee record prevented: Employee ID "${normalizedEmpId}" already exists.`
      );
    }

    const { data: created, error } = await client
      .from("hrms_employees")
      .insert({
        employee_id: normalizedEmpId,
        full_name: input.fullName.trim(),
        designation: input.designation.trim(),
        department: input.department.trim(),
        work_location: input.workLocation.trim(),
        employment_type: input.employmentType,
        employment_status: input.employmentStatus,
        legal_entity: input.legalEntity.trim(),
        reported_date_of_joining: input.reportedDateOfJoining,
        verification_status: "Pending",
        document_validated: false,
        hr_approved_by: null,
        hr_approved_at: null,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new HrmsConflictError(
          `Duplicate employee record prevented: Employee ID "${normalizedEmpId}" already exists.`
        );
      }
      throw new Error(error.message);
    }

    if (input.panMasked || input.bankAccountMasked || input.ctcAnnual !== undefined) {
      await client.from("hrms_employee_confidential").insert({
        employee_record_id: created.id,
        pan_masked: input.panMasked || null,
        bank_account_masked: input.bankAccountMasked || null,
        ctc_annual: input.ctcAnnual ?? null,
        currency: "INR",
      });
    }

    await client.from("hrms_audit_logs").insert({
      event_type: "EMPLOYEE_ONBOARDED",
      target_type: "employee",
      target_identifier: normalizedEmpId,
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: {
        designation: input.designation,
        department: input.department,
        initialVerificationStatus: "Pending",
      },
    });

    return mapSupabaseEmployee(created);
  }

  const state = readLocalStore(storePath);
  const duplicate = state.employees.find(
    (e) => e.employeeId.toLowerCase() === normalizedEmpId.toLowerCase()
  );
  if (duplicate) {
    throw new HrmsConflictError(
      `Duplicate employee record prevented: Employee ID "${normalizedEmpId}" already exists.`
    );
  }

  const record: HrmsEmployeeRecord = {
    id: crypto.randomUUID(),
    employeeId: normalizedEmpId,
    fullName: input.fullName.trim(),
    designation: input.designation.trim(),
    department: input.department.trim(),
    workLocation: input.workLocation.trim(),
    employmentType: input.employmentType,
    employmentStatus: input.employmentStatus,
    legalEntity: input.legalEntity.trim(),
    reportedDateOfJoining: input.reportedDateOfJoining,
    verificationStatus: "Pending",
    documentValidated: false,
    hrApprovedBy: null,
    hrApprovedAt: null,
    rejectionReason: null,
    createdAt: now,
    updatedAt: now,
  };

  state.employees.unshift(record);

  if (input.panMasked || input.bankAccountMasked || input.ctcAnnual !== undefined) {
    state.confidentialRecords.push({
      employeeRecordId: record.id,
      panMasked: input.panMasked || undefined,
      bankAccountMasked: input.bankAccountMasked || undefined,
      ctcAnnual: input.ctcAnnual,
      currency: "INR",
      updatedAt: now,
    });
  }

  appendAuditEntry(state, {
    eventType: "EMPLOYEE_ONBOARDED",
    targetType: "employee",
    targetIdentifier: record.employeeId,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: {
      designation: record.designation,
      department: record.department,
      initialVerificationStatus: "Pending",
    },
  });

  writeLocalStore(state, storePath);
  return record;
}

export async function createOfferLetterRecord(
  input: {
    offerReferenceNumber: string;
    employeeId?: string;
    candidateName: string;
    designation: string;
    department: string;
    workLocation: string;
    employmentType: HrmsEmploymentType;
    legalEntity: string;
    proposedDateOfJoining: string;
    issuanceDate: string;
    documentContentSummary: string;
  },
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<HrmsOfferLetterRecord> {
  const normalizedRef = input.offerReferenceNumber.trim();
  const documentHash = sha256Hex(
    `${normalizedRef}|${input.candidateName.trim()}|${input.issuanceDate}|${input.documentContentSummary.trim()}`
  );
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const { data: existing } = await client
      .from("hrms_offer_letters")
      .select("id")
      .ilike("offer_reference_number", normalizedRef)
      .maybeSingle();

    if (existing) {
      throw new HrmsConflictError(
        `Duplicate offer letter prevented: Reference "${normalizedRef}" already exists.`
      );
    }

    const { data: created, error } = await client
      .from("hrms_offer_letters")
      .insert({
        offer_reference_number: normalizedRef,
        employee_id: input.employeeId?.trim() || null,
        candidate_name: input.candidateName.trim(),
        designation: input.designation.trim(),
        department: input.department.trim(),
        work_location: input.workLocation.trim(),
        employment_type: input.employmentType,
        legal_entity: input.legalEntity.trim(),
        proposed_date_of_joining: input.proposedDateOfJoining,
        issuance_date: input.issuanceDate,
        document_hash: documentHash,
        document_validated: false,
        verification_status: "Pending",
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new HrmsConflictError(
          `Duplicate offer letter prevented: Reference "${normalizedRef}" already exists.`
        );
      }
      throw new Error(error.message);
    }

    await client.from("hrms_audit_logs").insert({
      event_type: "OFFER_LETTER_REGISTERED",
      target_type: "offer_letter",
      target_identifier: normalizedRef,
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: {
        candidateName: input.candidateName.trim(),
        documentHashPreview: documentHash.slice(0, 16),
      },
    });

    return mapSupabaseOffer(created);
  }

  const state = readLocalStore(storePath);
  const duplicate = state.offerLetters.find(
    (o) => o.offerReferenceNumber.toLowerCase() === normalizedRef.toLowerCase()
  );
  if (duplicate) {
    throw new HrmsConflictError(
      `Duplicate offer letter prevented: Reference "${normalizedRef}" already exists.`
    );
  }

  const record: HrmsOfferLetterRecord = {
    id: crypto.randomUUID(),
    offerReferenceNumber: normalizedRef,
    employeeId: input.employeeId?.trim() || null,
    candidateName: input.candidateName.trim(),
    designation: input.designation.trim(),
    department: input.department.trim(),
    workLocation: input.workLocation.trim(),
    employmentType: input.employmentType,
    legalEntity: input.legalEntity.trim(),
    proposedDateOfJoining: input.proposedDateOfJoining,
    issuanceDate: input.issuanceDate,
    documentHash,
    documentValidated: false,
    verificationStatus: "Pending",
    hrApprovedBy: null,
    hrApprovedAt: null,
    rejectionReason: null,
    createdAt: now,
    updatedAt: now,
  };

  state.offerLetters.unshift(record);
  appendAuditEntry(state, {
    eventType: "OFFER_LETTER_REGISTERED",
    targetType: "offer_letter",
    targetIdentifier: record.offerReferenceNumber,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: {
      candidateName: record.candidateName,
      documentHashPreview: documentHash.slice(0, 16),
    },
  });

  writeLocalStore(state, storePath);
  return record;
}

export async function addAndOptionallyValidateDocument(
  input: {
    targetType: "employee" | "offer_letter";
    targetId: string;
    documentType: HrmsDocumentType;
    documentReference: string;
    documentDigestInput: string;
    notes?: string;
  },
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<HrmsEmploymentDocument> {
  const checksum = sha256Hex(`${input.documentReference.trim()}|${input.documentDigestInput.trim()}`);
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const table = input.targetType === "employee" ? "hrms_employees" : "hrms_offer_letters";
    const { data: targetRow } = await client
      .from(table)
      .select("id")
      .eq("id", input.targetId)
      .maybeSingle();

    if (!targetRow) {
      throw new HrmsNotFoundError("Target record not found.");
    }

    const { data: created, error } = await client
      .from("hrms_employment_documents")
      .insert({
        target_type: input.targetType,
        target_id: input.targetId,
        document_type: input.documentType,
        document_reference: input.documentReference.trim(),
        sha256_checksum: checksum,
        validation_status: "Pending",
        notes: input.notes || null,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await client.from("hrms_audit_logs").insert({
      event_type: "DOCUMENT_ADDED",
      target_type: input.targetType,
      target_identifier: input.targetId,
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: { documentType: input.documentType, documentReference: input.documentReference.trim() },
    });

    return mapSupabaseDocument(created);
  }

  const state = readLocalStore(storePath);
  const exists =
    input.targetType === "employee"
      ? state.employees.some((e) => e.id === input.targetId)
      : state.offerLetters.some((o) => o.id === input.targetId);

  if (!exists) {
    throw new HrmsNotFoundError("Target record not found.");
  }

  const doc: HrmsEmploymentDocument = {
    id: crypto.randomUUID(),
    targetType: input.targetType,
    targetId: input.targetId,
    documentType: input.documentType,
    documentReference: input.documentReference.trim(),
    sha256Checksum: checksum,
    validationStatus: "Pending",
    validatedBy: null,
    validatedAt: null,
    notes: input.notes,
    createdAt: now,
  };

  state.documents.unshift(doc);
  appendAuditEntry(state, {
    eventType: "DOCUMENT_ADDED",
    targetType: input.targetType,
    targetIdentifier: input.targetId,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: { documentType: doc.documentType, documentReference: doc.documentReference },
  });

  writeLocalStore(state, storePath);
  return doc;
}

export async function validateEmploymentDocument(
  input: {
    documentId: string;
    validationStatus: "Validated" | "Rejected";
    notes?: string;
  },
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<HrmsEmploymentDocument> {
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const { data: doc } = await client
      .from("hrms_employment_documents")
      .select("*")
      .eq("id", input.documentId)
      .maybeSingle();

    if (!doc) throw new HrmsNotFoundError("Document not found.");

    const { data: updated, error } = await client
      .from("hrms_employment_documents")
      .update({
        validation_status: input.validationStatus,
        validated_by: actor.email,
        validated_at: now,
        notes: input.notes ?? doc.notes,
      })
      .eq("id", input.documentId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    const { data: allDocs } = await client
      .from("hrms_employment_documents")
      .select("validation_status")
      .eq("target_type", doc.target_type)
      .eq("target_id", doc.target_id);

    const hasValidated = (allDocs || []).some((d: any) => d.validation_status === "Validated");
    const table = doc.target_type === "employee" ? "hrms_employees" : "hrms_offer_letters";

    await client
      .from(table)
      .update({
        document_validated: hasValidated,
        ...(hasValidated ? {} : { verification_status: "Pending", hr_approved_at: null, hr_approved_by: null }),
        updated_at: now,
      })
      .eq("id", doc.target_id);

    await client.from("hrms_audit_logs").insert({
      event_type: "DOCUMENT_VALIDATED",
      target_type: doc.target_type,
      target_identifier: doc.target_id,
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: { documentId: input.documentId, validationStatus: input.validationStatus },
    });

    return mapSupabaseDocument(updated);
  }

  const state = readLocalStore(storePath);
  const docIdx = state.documents.findIndex((d) => d.id === input.documentId);
  if (docIdx === -1) {
    throw new HrmsNotFoundError("Document not found.");
  }

  const doc = state.documents[docIdx];
  const updatedDoc: HrmsEmploymentDocument = {
    ...doc,
    validationStatus: input.validationStatus,
    validatedBy: actor.email,
    validatedAt: now,
    notes: input.notes ?? doc.notes,
  };
  state.documents[docIdx] = updatedDoc;

  const hasValidatedDoc = state.documents.some(
    (d) =>
      d.targetType === doc.targetType &&
      d.targetId === doc.targetId &&
      d.validationStatus === "Validated"
  );

  if (doc.targetType === "employee") {
    const empIdx = state.employees.findIndex((e) => e.id === doc.targetId);
    if (empIdx >= 0) {
      state.employees[empIdx] = {
        ...state.employees[empIdx],
        documentValidated: hasValidatedDoc,
        verificationStatus: hasValidatedDoc
          ? state.employees[empIdx].verificationStatus
          : "Pending",
        hrApprovedAt: hasValidatedDoc ? state.employees[empIdx].hrApprovedAt : null,
        hrApprovedBy: hasValidatedDoc ? state.employees[empIdx].hrApprovedBy : null,
        updatedAt: now,
      };
    }
  } else {
    const offIdx = state.offerLetters.findIndex((o) => o.id === doc.targetId);
    if (offIdx >= 0) {
      state.offerLetters[offIdx] = {
        ...state.offerLetters[offIdx],
        documentValidated: hasValidatedDoc,
        verificationStatus: hasValidatedDoc
          ? state.offerLetters[offIdx].verificationStatus
          : "Pending",
        hrApprovedAt: hasValidatedDoc ? state.offerLetters[offIdx].hrApprovedAt : null,
        hrApprovedBy: hasValidatedDoc ? state.offerLetters[offIdx].hrApprovedBy : null,
        updatedAt: now,
      };
    }
  }

  appendAuditEntry(state, {
    eventType: "DOCUMENT_VALIDATED",
    targetType: doc.targetType,
    targetIdentifier: doc.targetId,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: {
      documentId: updatedDoc.id,
      validationStatus: updatedDoc.validationStatus,
      hasValidatedDoc,
    },
  });

  writeLocalStore(state, storePath);
  return updatedDoc;
}

export async function updateRecordVerificationStatus(
  targetType: "employee" | "offer_letter",
  input: {
    targetId: string;
    verificationStatus: Exclude<HrmsVerificationStatus, "Pending">;
    rejectionReason?: string;
  },
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<HrmsEmployeeRecord | HrmsOfferLetterRecord> {
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const table = targetType === "employee" ? "hrms_employees" : "hrms_offer_letters";
    const { data: existing } = await client
      .from(table)
      .select("*")
      .eq("id", input.targetId)
      .maybeSingle();

    if (!existing) throw new HrmsNotFoundError("Record not found.");

    if (input.verificationStatus === "Approved" && !existing.document_validated) {
      throw new HrmsValidationError(
        "Cannot activate verification: employment documentation must be validated by HR before approval."
      );
    }

    const { data: updated, error } = await client
      .from(table)
      .update({
        verification_status: input.verificationStatus,
        hr_approved_by: input.verificationStatus === "Approved" ? actor.email : null,
        hr_approved_at: input.verificationStatus === "Approved" ? now : null,
        rejection_reason:
          input.verificationStatus === "Rejected" || input.verificationStatus === "Revoked"
            ? input.rejectionReason || null
            : null,
        updated_at: now,
      })
      .eq("id", input.targetId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await client.from("hrms_audit_logs").insert({
      event_type: "HR_APPROVAL_UPDATED",
      target_type: targetType,
      target_identifier:
        targetType === "employee" ? updated.employee_id : updated.offer_reference_number,
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: { verificationStatus: input.verificationStatus },
    });

    return targetType === "employee"
      ? mapSupabaseEmployee(updated)
      : mapSupabaseOffer(updated);
  }

  const state = readLocalStore(storePath);
  if (targetType === "employee") {
    const idx = state.employees.findIndex((e) => e.id === input.targetId);
    if (idx === -1) throw new HrmsNotFoundError("Employee record not found.");
    const current = state.employees[idx];

    const hasValidatedDoc =
      current.documentValidated &&
      state.documents.some(
        (d) => d.targetType === "employee" && d.targetId === current.id && d.validationStatus === "Validated"
      );

    if (input.verificationStatus === "Approved" && !hasValidatedDoc) {
      appendAuditEntry(state, {
        eventType: "HR_APPROVAL_UPDATED",
        targetType: "employee",
        targetIdentifier: current.employeeId,
        actorRole: actor.role,
        actorIdentifier: actor.email,
        consentConfirmed: false,
        outcome: "Validation Failed",
        ipAddress: actor.ipAddress,
        details: { reason: "Attempted approval without validated employment documentation" },
      });
      writeLocalStore(state, storePath);
      throw new HrmsValidationError(
        "Cannot activate verification: employment documentation must be validated by HR before approval."
      );
    }

    const updated: HrmsEmployeeRecord = {
      ...current,
      verificationStatus: input.verificationStatus,
      hrApprovedBy: input.verificationStatus === "Approved" ? actor.email : null,
      hrApprovedAt: input.verificationStatus === "Approved" ? now : null,
      rejectionReason:
        input.verificationStatus === "Rejected" || input.verificationStatus === "Revoked"
          ? input.rejectionReason || null
          : null,
      updatedAt: now,
    };
    state.employees[idx] = updated;

    appendAuditEntry(state, {
      eventType: "HR_APPROVAL_UPDATED",
      targetType: "employee",
      targetIdentifier: updated.employeeId,
      actorRole: actor.role,
      actorIdentifier: actor.email,
      consentConfirmed: false,
      outcome: "Success",
      ipAddress: actor.ipAddress,
      details: { verificationStatus: updated.verificationStatus },
    });

    writeLocalStore(state, storePath);
    return updated;
  }

  const idx = state.offerLetters.findIndex((o) => o.id === input.targetId);
  if (idx === -1) throw new HrmsNotFoundError("Offer letter record not found.");
  const current = state.offerLetters[idx];

  const hasValidatedDoc =
    current.documentValidated &&
    state.documents.some(
      (d) =>
        d.targetType === "offer_letter" && d.targetId === current.id && d.validationStatus === "Validated"
    );

  if (input.verificationStatus === "Approved" && !hasValidatedDoc) {
    appendAuditEntry(state, {
      eventType: "HR_APPROVAL_UPDATED",
      targetType: "offer_letter",
      targetIdentifier: current.offerReferenceNumber,
      actorRole: actor.role,
      actorIdentifier: actor.email,
      consentConfirmed: false,
      outcome: "Validation Failed",
      ipAddress: actor.ipAddress,
      details: { reason: "Attempted offer approval without validated documentation" },
    });
    writeLocalStore(state, storePath);
    throw new HrmsValidationError(
      "Cannot activate offer verification: offer letter documentation must be validated by HR before approval."
    );
  }

  const updated: HrmsOfferLetterRecord = {
    ...current,
    verificationStatus: input.verificationStatus,
    hrApprovedBy: input.verificationStatus === "Approved" ? actor.email : null,
    hrApprovedAt: input.verificationStatus === "Approved" ? now : null,
    rejectionReason:
      input.verificationStatus === "Rejected" || input.verificationStatus === "Revoked"
        ? input.rejectionReason || null
        : null,
    updatedAt: now,
  };
  state.offerLetters[idx] = updated;

  appendAuditEntry(state, {
    eventType: "HR_APPROVAL_UPDATED",
    targetType: "offer_letter",
    targetIdentifier: updated.offerReferenceNumber,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: { verificationStatus: updated.verificationStatus },
  });

  writeLocalStore(state, storePath);
  return updated;
}

export async function createAuthorizedVerifier(
  input: { organizationName: string; verifierEmail: string },
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<{ verifier: Omit<HrmsAuthorizedVerifier, "tokenHash">; plaintextToken: string }> {
  const plaintextToken = `rmt_ver_${crypto.randomBytes(18).toString("hex")}`;
  const tokenHash = sha256Hex(plaintextToken);
  const tokenPrefix = plaintextToken.slice(0, 14);
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const { data: created, error } = await client
      .from("hrms_authorized_verifiers")
      .insert({
        organization_name: input.organizationName.trim(),
        verifier_email: input.verifierEmail.trim().toLowerCase(),
        token_hash: tokenHash,
        token_prefix: tokenPrefix,
        is_active: true,
        created_by: actor.email,
      })
      .select("id, organization_name, verifier_email, token_prefix, is_active, created_by, created_at, revoked_at")
      .single();

    if (error) throw new Error(error.message);

    await client.from("hrms_audit_logs").insert({
      event_type: "VERIFIER_TOKEN_CREATED",
      target_type: "verifier",
      target_identifier: input.verifierEmail.trim().toLowerCase(),
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: { organizationName: input.organizationName.trim(), tokenPrefix },
    });

    return {
      verifier: {
        id: created.id,
        organizationName: created.organization_name,
        verifierEmail: created.verifier_email,
        tokenPrefix: created.token_prefix,
        isActive: created.is_active,
        createdBy: created.created_by,
        createdAt: created.created_at,
        revokedAt: created.revoked_at,
      },
      plaintextToken,
    };
  }

  const state = readLocalStore(storePath);
  const verifier: HrmsAuthorizedVerifier = {
    id: crypto.randomUUID(),
    organizationName: input.organizationName.trim(),
    verifierEmail: input.verifierEmail.trim().toLowerCase(),
    tokenHash,
    tokenPrefix,
    isActive: true,
    createdBy: actor.email,
    createdAt: now,
    revokedAt: null,
  };

  state.verifiers.unshift(verifier);
  appendAuditEntry(state, {
    eventType: "VERIFIER_TOKEN_CREATED",
    targetType: "verifier",
    targetIdentifier: verifier.verifierEmail,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: { organizationName: verifier.organizationName, tokenPrefix },
  });

  writeLocalStore(state, storePath);
  const { tokenHash: _ignored, ...safeVerifier } = verifier;
  return { verifier: safeVerifier, plaintextToken };
}

export async function revokeAuthorizedVerifier(
  verifierId: string,
  actor: { email: string; role: string; ipAddress: string },
  storePath?: string
): Promise<void> {
  const now = new Date().toISOString();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    await client
      .from("hrms_authorized_verifiers")
      .update({ is_active: false, revoked_at: now })
      .eq("id", verifierId);

    await client.from("hrms_audit_logs").insert({
      event_type: "VERIFIER_TOKEN_REVOKED",
      target_type: "verifier",
      target_identifier: verifierId,
      actor_role: actor.role,
      actor_identifier: actor.email,
      consent_confirmed: false,
      outcome: "Success",
      ip_address: actor.ipAddress,
      details: {},
    });
    return;
  }

  const state = readLocalStore(storePath);
  const idx = state.verifiers.findIndex((v) => v.id === verifierId);
  if (idx === -1) throw new HrmsNotFoundError("Authorized verifier not found.");

  state.verifiers[idx] = {
    ...state.verifiers[idx],
    isActive: false,
    revokedAt: now,
  };

  appendAuditEntry(state, {
    eventType: "VERIFIER_TOKEN_REVOKED",
    targetType: "verifier",
    targetIdentifier: state.verifiers[idx].verifierEmail,
    actorRole: actor.role,
    actorIdentifier: actor.email,
    consentConfirmed: false,
    outcome: "Success",
    ipAddress: actor.ipAddress,
    details: { verifierId },
  });

  writeLocalStore(state, storePath);
}

export async function verifyVerifierToken(
  token: string,
  storePath?: string
): Promise<{ authorized: boolean; verifier?: Omit<HrmsAuthorizedVerifier, "tokenHash"> }> {
  const trimmed = token.trim();
  if (!trimmed) return { authorized: false };

  const envKey = process.env.HRMS_VERIFIER_ACCESS_KEY?.trim();
  if (envKey && trimmed.length === envKey.length) {
    const a = Buffer.from(trimmed);
    const b = Buffer.from(envKey);
    if (crypto.timingSafeEqual(a, b)) {
      return { authorized: true };
    }
  }

  const tokenHash = sha256Hex(trimmed);
  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    const { data } = await client
      .from("hrms_authorized_verifiers")
      .select("id, organization_name, verifier_email, token_prefix, is_active, created_by, created_at, revoked_at")
      .eq("token_hash", tokenHash)
      .eq("is_active", true)
      .maybeSingle();

    if (!data) return { authorized: false };
    return {
      authorized: true,
      verifier: {
        id: data.id,
        organizationName: data.organization_name,
        verifierEmail: data.verifier_email,
        tokenPrefix: data.token_prefix,
        isActive: data.is_active,
        createdBy: data.created_by,
        createdAt: data.created_at,
        revokedAt: data.revoked_at,
      },
    };
  }

  const state = readLocalStore(storePath);
  const found = state.verifiers.find((v) => v.tokenHash === tokenHash && v.isActive);
  if (!found) return { authorized: false };
  const { tokenHash: _ignored, ...safe } = found;
  return { authorized: true, verifier: safe };
}

export async function logSecurityEvent(
  event: {
    eventType: HrmsAuditEventType;
    targetType: "employee" | "offer_letter" | "verifier" | "system";
    targetIdentifier: string;
    actorRole: string;
    actorIdentifier: string;
    consentConfirmed: boolean;
    outcome: HrmsAuditLog["outcome"];
    ipAddress: string;
    details?: Record<string, unknown>;
  },
  storePath?: string
): Promise<void> {
  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    await client.from("hrms_audit_logs").insert({
      event_type: event.eventType,
      target_type: event.targetType,
      target_identifier: event.targetIdentifier,
      actor_role: event.actorRole,
      actor_identifier: event.actorIdentifier,
      consent_confirmed: event.consentConfirmed,
      outcome: event.outcome,
      ip_address: event.ipAddress,
      details: event.details || {},
    });
    return;
  }

  const state = readLocalStore(storePath);
  appendAuditEntry(state, {
    eventType: event.eventType,
    targetType: event.targetType,
    targetIdentifier: event.targetIdentifier,
    actorRole: event.actorRole,
    actorIdentifier: event.actorIdentifier,
    consentConfirmed: event.consentConfirmed,
    outcome: event.outcome,
    ipAddress: event.ipAddress,
    details: event.details || {},
  });
  writeLocalStore(state, storePath);
}

export async function executeVerificationLookup(
  params: {
    targetType: "employee" | "offer_letter";
    identifier: string;
    verifierName: string;
    verifierEmail: string;
    verifierOrganization: string;
    consentReference: string;
    employeeConsent: boolean;
    actorRole: string;
    ipAddress: string;
  },
  storePath?: string
): Promise<{
  verified: boolean;
  status: "Verified" | "Record Not Found";
  data: ApprovedEmployeeVerificationView | ApprovedOfferVerificationView | null;
  verifiedAt: string;
}> {
  const verifiedAt = new Date().toISOString();
  const normalizedId = params.identifier.trim();

  if (!storePath && (await shouldUseSupabase())) {
    const client = getAdminClient()!;
    await client.from("hrms_verification_consents").insert({
      target_type: params.targetType,
      target_identifier: normalizedId,
      verifier_name: params.verifierName.trim(),
      verifier_email: params.verifierEmail.trim().toLowerCase(),
      verifier_organization: params.verifierOrganization.trim(),
      consent_confirmed: params.employeeConsent,
      consent_reference: params.consentReference.trim(),
    });

    if (params.targetType === "employee") {
      const { data: empRow } = await client
        .from("hrms_employees")
        .select("*")
        .ilike("employee_id", normalizedId)
        .eq("verification_status", "Approved")
        .eq("document_validated", true)
        .maybeSingle();

      const found = empRow ? mapSupabaseEmployee(empRow) : null;
      const isApproved = Boolean(found && found.hrApprovedAt);

      await client.from("hrms_audit_logs").insert({
        event_type: "VERIFIER_SEARCH_EMPLOYEE",
        target_type: "employee",
        target_identifier: normalizedId,
        actor_role: params.actorRole,
        actor_identifier: params.verifierEmail.trim().toLowerCase(),
        consent_confirmed: params.employeeConsent,
        outcome: isApproved ? "Success" : "Not Found",
        ip_address: params.ipAddress,
        details: {
          verifierOrganization: params.verifierOrganization.trim(),
          consentReference: params.consentReference.trim(),
        },
      });

      return isApproved && found
        ? {
            verified: true,
            status: "Verified",
            data: toApprovedEmployeeView(found, verifiedAt),
            verifiedAt,
          }
        : { verified: false, status: "Record Not Found", data: null, verifiedAt };
    }

    let { data: offerRow } = await client
      .from("hrms_offer_letters")
      .select("*")
      .ilike("offer_reference_number", normalizedId)
      .eq("verification_status", "Approved")
      .eq("document_validated", true)
      .maybeSingle();

    if (!offerRow) {
      const byEmpRes = await client
        .from("hrms_offer_letters")
        .select("*")
        .ilike("employee_id", normalizedId)
        .eq("verification_status", "Approved")
        .eq("document_validated", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      offerRow = byEmpRes.data;
    }

    const foundOffer = offerRow ? mapSupabaseOffer(offerRow) : null;
    let approvedView: ApprovedOfferVerificationView | null =
      foundOffer && foundOffer.hrApprovedAt
        ? toApprovedOfferView(foundOffer, verifiedAt)
        : null;

    if (!approvedView) {
      const { data: empRow } = await client
        .from("hrms_employees")
        .select("*")
        .ilike("employee_id", normalizedId)
        .eq("verification_status", "Approved")
        .eq("document_validated", true)
        .maybeSingle();

      if (empRow && empRow.hr_approved_at) {
        const { data: docRow } = await client
          .from("hrms_employment_documents")
          .select("*")
          .eq("target_type", "employee")
          .eq("target_id", empRow.id)
          .eq("document_type", "Offer Letter")
          .eq("validation_status", "Validated")
          .order("validated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (docRow) {
          approvedView = toApprovedOfferFromEmployeeDoc(
            mapSupabaseEmployee(empRow),
            mapSupabaseDocument(docRow),
            verifiedAt
          );
        }
      }
    }

    const isApproved = Boolean(approvedView);

    await client.from("hrms_audit_logs").insert({
      event_type: "VERIFIER_SEARCH_OFFER_LETTER",
      target_type: "offer_letter",
      target_identifier: normalizedId,
      actor_role: params.actorRole,
      actor_identifier: params.verifierEmail.trim().toLowerCase(),
      consent_confirmed: params.employeeConsent,
      outcome: isApproved ? "Success" : "Not Found",
      ip_address: params.ipAddress,
      details: {
        verifierOrganization: params.verifierOrganization.trim(),
        consentReference: params.consentReference.trim(),
      },
    });

    return approvedView
      ? {
          verified: true,
          status: "Verified",
          data: approvedView,
          verifiedAt,
        }
      : { verified: false, status: "Record Not Found", data: null, verifiedAt };
  }

  const state = readLocalStore(storePath);
  state.consents.unshift({
    id: crypto.randomUUID(),
    targetType: params.targetType,
    targetIdentifier: normalizedId,
    verifierName: params.verifierName.trim(),
    verifierEmail: params.verifierEmail.trim().toLowerCase(),
    verifierOrganization: params.verifierOrganization.trim(),
    consentConfirmed: params.employeeConsent,
    consentReference: params.consentReference.trim(),
    createdAt: verifiedAt,
  });

  if (params.targetType === "employee") {
    const match = state.employees.find(
      (e) =>
        e.employeeId.toLowerCase() === normalizedId.toLowerCase() &&
        e.verificationStatus === "Approved" &&
        e.documentValidated === true &&
        Boolean(e.hrApprovedAt)
    );

    appendAuditEntry(state, {
      eventType: "VERIFIER_SEARCH_EMPLOYEE",
      targetType: "employee",
      targetIdentifier: normalizedId,
      actorRole: params.actorRole,
      actorIdentifier: params.verifierEmail.trim().toLowerCase(),
      consentConfirmed: params.employeeConsent,
      outcome: match ? "Success" : "Not Found",
      ipAddress: params.ipAddress,
      details: {
        verifierOrganization: params.verifierOrganization.trim(),
        consentReference: params.consentReference.trim(),
      },
    });
    writeLocalStore(state, storePath);

    return match
      ? {
          verified: true,
          status: "Verified",
          data: toApprovedEmployeeView(match, verifiedAt),
          verifiedAt,
        }
      : { verified: false, status: "Record Not Found", data: null, verifiedAt };
  }

  const matchOffer = state.offerLetters.find(
    (o) =>
      (o.offerReferenceNumber.toLowerCase() === normalizedId.toLowerCase() ||
        (o.employeeId && o.employeeId.toLowerCase() === normalizedId.toLowerCase())) &&
      o.verificationStatus === "Approved" &&
      o.documentValidated === true &&
      Boolean(o.hrApprovedAt)
  );

  let approvedLocalView: ApprovedOfferVerificationView | null = matchOffer
    ? toApprovedOfferView(matchOffer, verifiedAt)
    : null;

  if (!approvedLocalView) {
    const empMatch = state.employees.find(
      (e) =>
        e.employeeId.toLowerCase() === normalizedId.toLowerCase() &&
        e.verificationStatus === "Approved" &&
        e.documentValidated === true &&
        Boolean(e.hrApprovedAt)
    );
    if (empMatch) {
      const offerDoc = state.documents.find(
        (d) =>
          d.targetType === "employee" &&
          d.targetId === empMatch.id &&
          d.documentType === "Offer Letter" &&
          d.validationStatus === "Validated"
      );
      if (offerDoc) {
        approvedLocalView = toApprovedOfferFromEmployeeDoc(
          empMatch,
          offerDoc,
          verifiedAt
        );
      }
    }
  }

  appendAuditEntry(state, {
    eventType: "VERIFIER_SEARCH_OFFER_LETTER",
    targetType: "offer_letter",
    targetIdentifier: normalizedId,
    actorRole: params.actorRole,
    actorIdentifier: params.verifierEmail.trim().toLowerCase(),
    consentConfirmed: params.employeeConsent,
    outcome: approvedLocalView ? "Success" : "Not Found",
    ipAddress: params.ipAddress,
    details: {
      verifierOrganization: params.verifierOrganization.trim(),
      consentReference: params.consentReference.trim(),
    },
  });
  writeLocalStore(state, storePath);

  return approvedLocalView
    ? {
        verified: true,
        status: "Verified",
        data: approvedLocalView,
        verifiedAt,
      }
    : { verified: false, status: "Record Not Found", data: null, verifiedAt };
}

function mapSupabaseEmployee(row: any): HrmsEmployeeRecord {
  return {
    id: row.id,
    employeeId: row.employee_id,
    fullName: row.full_name,
    designation: row.designation,
    department: row.department,
    workLocation: row.work_location,
    employmentType: row.employment_type,
    employmentStatus: row.employment_status,
    legalEntity: row.legal_entity,
    reportedDateOfJoining: row.reported_date_of_joining,
    verificationStatus: row.verification_status,
    documentValidated: Boolean(row.document_validated),
    hrApprovedBy: row.hr_approved_by,
    hrApprovedAt: row.hr_approved_at,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSupabaseOffer(row: any): HrmsOfferLetterRecord {
  return {
    id: row.id,
    offerReferenceNumber: row.offer_reference_number,
    employeeId: row.employee_id,
    candidateName: row.candidate_name,
    designation: row.designation,
    department: row.department,
    workLocation: row.work_location,
    employmentType: row.employment_type,
    legalEntity: row.legal_entity,
    proposedDateOfJoining: row.proposed_date_of_joining,
    issuanceDate: row.issuance_date,
    documentHash: row.document_hash,
    documentValidated: Boolean(row.document_validated),
    verificationStatus: row.verification_status,
    hrApprovedBy: row.hr_approved_by,
    hrApprovedAt: row.hr_approved_at,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSupabaseDocument(row: any): HrmsEmploymentDocument {
  return {
    id: row.id,
    targetType: row.target_type,
    targetId: row.target_id,
    documentType: row.document_type,
    documentReference: row.document_reference,
    sha256Checksum: row.sha256_checksum,
    validationStatus: row.validation_status,
    validatedBy: row.validated_by,
    validatedAt: row.validated_at,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapSupabaseConsent(row: any): HrmsVerificationConsent {
  return {
    id: row.id,
    targetType: row.target_type,
    targetIdentifier: row.target_identifier,
    verifierName: row.verifier_name,
    verifierEmail: row.verifier_email,
    verifierOrganization: row.verifier_organization,
    consentConfirmed: Boolean(row.consent_confirmed),
    consentReference: row.consent_reference,
    createdAt: row.created_at,
  };
}

function mapSupabaseAudit(row: any): HrmsAuditLog {
  return {
    id: row.id,
    eventType: row.event_type,
    targetType: row.target_type,
    targetIdentifier: row.target_identifier,
    actorRole: row.actor_role,
    actorIdentifier: row.actor_identifier,
    consentConfirmed: Boolean(row.consent_confirmed),
    outcome: row.outcome,
    ipAddress: row.ip_address || "unknown",
    details: row.details || {},
    createdAt: row.created_at,
  };
}
