"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  AlertCircle,
  CheckCircle2,
  Building2,
  MapPin,
  Briefcase,
  Calendar,
  FileText,
  Lock,
  Loader2,
  Printer,
  KeyRound,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import type {
  ApprovedEmployeeVerificationView,
  ApprovedOfferVerificationView,
} from "@/types/hrms";

interface LookupOutcome {
  status: "Verified" | "Record Not Found" | null;
  data: ApprovedEmployeeVerificationView | ApprovedOfferVerificationView | null;
  verifiedAt: string | null;
  error: string | null;
}

const EMPTY_OUTCOME: LookupOutcome = {
  status: null,
  data: null,
  verifiedAt: null,
  error: null,
};

function VerificationResultCard({
  outcome,
  sectionLabel,
}: {
  outcome: LookupOutcome;
  sectionLabel: string;
}) {
  if (outcome.error) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-xs text-amber-900 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-bold text-sm text-amber-900">
            {sectionLabel}: {outcome.status || "Verification Blocked"}
          </h4>
          <p className="leading-relaxed text-amber-800">{outcome.error}</p>
          {outcome.verifiedAt && (
            <p className="text-[11px] font-mono text-amber-700 pt-1">
              Audit Timestamp: {outcome.verifiedAt}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!outcome.data || outcome.status !== "Verified") {
    return null;
  }

  const verifiedData = outcome.data;

  return (
    <div className="rounded-2xl border border-emerald-300 bg-white p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                Verified — HR Approved
              </span>
              <span className="text-xs font-mono text-neutral-500">
                {verifiedData.verificationType === "employee"
                  ? `EMP ID: ${verifiedData.employeeId}`
                  : `OFFER REF: ${verifiedData.offerReferenceNumber}${
                      verifiedData.employeeId
                        ? ` · EMP ID: ${verifiedData.employeeId}`
                        : ""
                    }`}
              </span>
            </div>
            <h3 className="text-xl font-extrabold text-neutral-900 mt-1">
              {verifiedData.verificationType === "employee"
                ? verifiedData.fullName
                : verifiedData.candidateName}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 space-y-1">
          <div className="text-xs text-neutral-500 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5" /> Designation &amp; Department
          </div>
          <div className="font-bold text-neutral-900">
            {verifiedData.designation}
          </div>
          <div className="text-xs text-neutral-600">
            {verifiedData.department} · {verifiedData.employmentType}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 space-y-1">
          <div className="text-xs text-neutral-500 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" /> Legal Employing Entity
          </div>
          <div className="font-bold text-neutral-900">
            {verifiedData.legalEntity}
          </div>
          <div className="text-xs text-neutral-600 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {verifiedData.workLocation}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 space-y-1">
          <div className="text-xs text-neutral-500 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {verifiedData.verificationType === "employee"
              ? "Date of Joining & Status"
              : "Offer Issuance & Joining Date"}
          </div>
          {verifiedData.verificationType === "employee" ? (
            <>
              <div className="font-bold text-neutral-900">
                {verifiedData.dateOfJoining}
              </div>
              <div className="text-xs text-emerald-700 font-semibold">
                Employment Status: {verifiedData.employmentStatus}
              </div>
            </>
          ) : (
            <>
              <div className="font-bold text-neutral-900">
                Proposed DOJ: {verifiedData.proposedDateOfJoining}
              </div>
              <div className="text-xs text-neutral-600">
                Issued: {verifiedData.issuanceDate} · Hash:{" "}
                <span className="font-mono">
                  {verifiedData.documentHashPreview}...
                </span>
              </div>
            </>
          )}
        </div>

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 space-y-1">
          <div className="text-xs text-neutral-500">
            Verification Audit Metadata
          </div>
          <div className="text-xs text-neutral-700 font-mono">
            HR Approved: {verifiedData.hrApprovedAt}
          </div>
          <div className="text-xs text-neutral-700 font-mono">
            Verified At: {verifiedData.verifiedAt}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-neutral-900 text-neutral-200 p-4 text-xs flex items-center gap-3">
        <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          <strong>Confidentiality Enforcement:</strong> Compensation, CTC, PAN,
          bank account numbers, and personal contact records are segregated and
          excluded from verification responses.
        </span>
      </div>
    </div>
  );
}

function VerifyEmployeeContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") || "";

  // Shared authorized verifier & employee consent credentials
  const [verifierName, setVerifierName] = useState("");
  const [verifierEmail, setVerifierEmail] = useState("");
  const [verifierOrganization, setVerifierOrganization] = useState("");
  const [consentReference, setConsentReference] = useState("");
  const [verifierToken, setVerifierToken] = useState("");
  const [employeeConsent, setEmployeeConsent] = useState(false);

  // Section 1: Employee verification state
  const [employeeIdQuery, setEmployeeIdQuery] = useState(initialId);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [employeeOutcome, setEmployeeOutcome] =
    useState<LookupOutcome>(EMPTY_OUTCOME);

  // Section 2: Offer letter verification state (lookup by Employee ID)
  const [offerEmployeeIdQuery, setOfferEmployeeIdQuery] = useState(initialId);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerOutcome, setOfferOutcome] =
    useState<LookupOutcome>(EMPTY_OUTCOME);

  const runVerification = async (
    targetType: "employee" | "offer_letter",
    identifier: string,
    setLoading: (val: boolean) => void,
    setOutcome: (val: LookupOutcome) => void
  ) => {
    setLoading(true);
    setOutcome(EMPTY_OUTCOME);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (verifierToken.trim()) {
        headers["x-verifier-token"] = verifierToken.trim();
      }

      const payload =
        targetType === "offer_letter"
          ? {
              targetType: "offer_letter",
              identifier: identifier.trim(),
              ...(verifierName.trim() ? { verifierName: verifierName.trim() } : {}),
              ...(verifierEmail.trim() ? { verifierEmail: verifierEmail.trim() } : {}),
              ...(verifierOrganization.trim()
                ? { verifierOrganization: verifierOrganization.trim() }
                : {}),
              ...(consentReference.trim()
                ? { consentReference: consentReference.trim() }
                : {}),
              ...(verifierToken.trim()
                ? { verifierToken: verifierToken.trim() }
                : {}),
            }
          : {
              targetType: "employee",
              identifier: identifier.trim(),
              verifierName: verifierName.trim(),
              verifierEmail: verifierEmail.trim(),
              verifierOrganization: verifierOrganization.trim(),
              consentReference: consentReference.trim(),
              employeeConsent,
              verifierToken: verifierToken.trim() || undefined,
            };

      const res = await fetch("/api/hrms/verify", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (res.status === 404) {
        setOutcome({
          status: "Record Not Found",
          data: null,
          verifiedAt: json.verifiedAt || new Date().toISOString(),
          error:
            json.error ||
            "No approved and document-validated record found for this Employee ID.",
        });
        return;
      }

      if (!res.ok) {
        throw new Error(
          json.error || "Verification request could not be completed."
        );
      }

      setOutcome({
        status: "Verified",
        data: json.data,
        verifiedAt: json.verifiedAt,
        error: null,
      });
    } catch (err: any) {
      setOutcome({
        status: null,
        data: null,
        verifiedAt: null,
        error: err.message || "Failed to execute verification.",
      });
    } finally {
      setLoading(false);
    }
  };

  const canRunLookup =
    Boolean(employeeConsent) &&
    Boolean(verifierName.trim()) &&
    Boolean(verifierEmail.trim()) &&
    Boolean(verifierOrganization.trim()) &&
    Boolean(consentReference.trim());

  return (
    <div className="min-h-screen bg-neutral-50/50 pb-24">
      {/* Header Banner */}
      <section className="border-b border-neutral-200 bg-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Authorized HR &amp; Offer Verification Portal</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-neutral-900 tracking-tight">
              Verify Employment &amp; Offer Letters
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
              Authorized background verification portal for checking HR-approved
              employment records and offer letters by Employee ID with explicit
              employee consent. Confidential financial fields (salary, CTC, PAN,
              bank accounts) are strictly excluded.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Shared Verifier Authorization & Employee Consent Card */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-black" />
              1. Authorized Verifier &amp; Employee Consent
            </h2>
            <p className="text-xs text-neutral-500">
              Required once for both Employee Verification and Offer Letter
              Verification sections below.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Verifier Full Name *
              </label>
              <input
                type="text"
                required
                value={verifierName}
                onChange={(e) => setVerifierName(e.target.value)}
                placeholder="e.g. Priya Verma"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Verifier Work Email *
              </label>
              <input
                type="email"
                required
                value={verifierEmail}
                onChange={(e) => setVerifierEmail(e.target.value)}
                placeholder="bgv@agency.com"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Verifying Organization *
              </label>
              <input
                type="text"
                required
                value={verifierOrganization}
                onChange={(e) => setVerifierOrganization(e.target.value)}
                placeholder="e.g. AuthBridge / Employer HR"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Consent Reference / Authorization ID *
              </label>
              <input
                type="text"
                required
                value={consentReference}
                onChange={(e) => setConsentReference(e.target.value)}
                placeholder="e.g. CONSENT-2026-991"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 font-mono focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Authorized Verifier Access Token{" "}
                <span className="font-normal text-neutral-500">
                  (Required unless signed in as HR Admin/Reviewer)
                </span>
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="password"
                  value={verifierToken}
                  onChange={(e) => setVerifierToken(e.target.value)}
                  placeholder="rmt_ver_..."
                  className="w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-4 py-2.5 text-sm text-neutral-900 font-mono focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={employeeConsent}
              onChange={(e) => setEmployeeConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-black focus:ring-black"
            />
            <span className="text-xs text-neutral-700 leading-relaxed">
              <strong>Employee / Candidate Consent Confirmation:</strong> I
              confirm that I have obtained written authorization from the
              subject to perform this background verification lookup, and I
              understand this search is rate-limited and recorded in the
              immutable audit log.
            </span>
          </label>
        </div>

        {/* SECTION 1: EMPLOYEE BACKGROUND VERIFICATION */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-black" />
              2. Employee Verification (by Employee ID)
            </h2>
            <p className="text-xs text-neutral-500">
              Search approved employment records using the Employee ID.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerification(
                "employee",
                employeeIdQuery,
                setEmployeeLoading,
                setEmployeeOutcome
              );
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                required
                value={employeeIdQuery}
                onChange={(e) => setEmployeeIdQuery(e.target.value)}
                placeholder="Enter Employee ID (e.g. 876459390)"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 pl-10 pr-4 py-3 text-sm text-neutral-900 font-mono placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
            <button
              type="submit"
              disabled={
                employeeLoading || !employeeIdQuery.trim() || !canRunLookup
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50 transition-colors"
            >
              {employeeLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              Verify Employee
            </button>
          </form>

          <VerificationResultCard
            outcome={employeeOutcome}
            sectionLabel="Employee Verification Result"
          />
        </section>

        {/* SECTION 2: OFFER LETTER VERIFICATION (BY EMPLOYEE ID - OPEN TO ALL VISITORS) */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-black" />
                3. Offer Letter Verification (by Employee ID)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                Open to All Visitors
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              Verify an issued and HR-approved offer letter using the Employee ID
              (or Offer Reference Number). No access token required.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerification(
                "offer_letter",
                offerEmployeeIdQuery,
                setOfferLoading,
                setOfferOutcome
              );
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                required
                value={offerEmployeeIdQuery}
                onChange={(e) => setOfferEmployeeIdQuery(e.target.value)}
                placeholder="Enter Employee ID (e.g. 876459390)"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 pl-10 pr-4 py-3 text-sm text-neutral-900 font-mono placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
            <button
              type="submit"
              disabled={offerLoading || !offerEmployeeIdQuery.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50 transition-colors"
            >
              {offerLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              Verify Offer Letter
            </button>
          </form>

          <VerificationResultCard
            outcome={offerOutcome}
            sectionLabel="Offer Letter Verification Result"
          />
        </section>

        {/* Confidentiality & Admin Link */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-neutral-600">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Salary, CTC, PAN, and bank details are never disclosed. Managed via
              HR Admin Console.
            </span>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 font-bold text-neutral-900 hover:underline shrink-0"
          >
            Open HR Admin Console <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmployeePage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-neutral-500">
          Loading employee &amp; offer verification portal...
        </div>
      }
    >
      <VerifyEmployeeContent />
    </Suspense>
  );
}
