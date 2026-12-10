"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  FileText,
  KeyRound,
  History,
  Plus,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  FileCheck2,
  Copy,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type {
  HrmsAuditLog,
  HrmsAuthorizedVerifier,
  HrmsEmployeeRecord,
  HrmsEmploymentDocument,
  HrmsOfferLetterRecord,
} from "@/types/hrms";

type SubView = "employees" | "offers" | "verifiers" | "audit";

export const HrmsVerificationTab: React.FC = () => {
  const [subView, setSubView] = useState<SubView>("employees");
  const [loading, setLoading] = useState(true);
  const [backendMode, setBackendMode] = useState<string>("local-json-db");
  const [employees, setEmployees] = useState<HrmsEmployeeRecord[]>([]);
  const [offerLetters, setOfferLetters] = useState<HrmsOfferLetterRecord[]>([]);
  const [documents, setDocuments] = useState<HrmsEmploymentDocument[]>([]);
  const [verifiers, setVerifiers] = useState<
    Omit<HrmsAuthorizedVerifier, "tokenHash">[]
  >([]);
  const [auditLogs, setAuditLogs] = useState<HrmsAuditLog[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [docModalTarget, setDocModalTarget] = useState<{
    targetType: "employee" | "offer_letter";
    targetId: string;
    label: string;
  } | null>(null);
  const [isVerifierModalOpen, setIsVerifierModalOpen] = useState(false);
  const [issuedTokenBanner, setIssuedTokenBanner] = useState<string | null>(
    null
  );

  // Forms
  const [empForm, setEmpForm] = useState({
    employeeId: "",
    fullName: "",
    designation: "",
    department: "",
    workLocation: "",
    employmentType: "Full-Time" as const,
    employmentStatus: "Active" as const,
    legalEntity: "",
    reportedDateOfJoining: "",
  });

  const [offerForm, setOfferForm] = useState({
    offerReferenceNumber: "",
    employeeId: "",
    candidateName: "",
    designation: "",
    department: "",
    workLocation: "",
    employmentType: "Full-Time" as const,
    legalEntity: "",
    proposedDateOfJoining: "",
    issuanceDate: "",
    documentContentSummary: "",
  });

  const [docForm, setDocForm] = useState({
    documentType: "Offer Letter" as const,
    documentReference: "",
    documentDigestInput: "",
    notes: "",
  });

  const [verifierForm, setVerifierForm] = useState({
    organizationName: "",
    verifierEmail: "",
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/hrms/employees");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load HRMS records");
      }
      setEmployees(json.employees || []);
      setOfferLetters(json.offerLetters || []);
      setDocuments(json.documents || []);
      setVerifiers(json.verifiers || []);
      setAuditLogs(json.auditLogs || []);
      setBackendMode(json.backend || "local-json-db");
    } catch (err: any) {
      setErrorMsg(err.message || "Could not load HRMS database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch("/api/hrms/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(empForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create employee");

      setIsEmpModalOpen(false);
      setEmpForm({
        employeeId: "",
        fullName: "",
        designation: "",
        department: "",
        workLocation: "",
        employmentType: "Full-Time",
        employmentStatus: "Active",
        legalEntity: "",
        reportedDateOfJoining: "",
      });
      showToast(
        `Employee ${json.data.employeeId} onboarded as Pending (document validation required).`
      );
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch("/api/hrms/offer-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(offerForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to register offer");

      setIsOfferModalOpen(false);
      setOfferForm({
        offerReferenceNumber: "",
        employeeId: "",
        candidateName: "",
        designation: "",
        department: "",
        workLocation: "",
        employmentType: "Full-Time",
        legalEntity: "",
        proposedDateOfJoining: "",
        issuanceDate: "",
        documentContentSummary: "",
      });
      showToast(
        `Offer letter ${json.data.offerReferenceNumber} registered as Pending.`
      );
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAttachDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docModalTarget) return;
    setErrorMsg(null);
    try {
      const res = await fetch("/api/hrms/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: docModalTarget.targetType,
          targetId: docModalTarget.targetId,
          ...docForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to attach document");

      setDocModalTarget(null);
      setDocForm({
        documentType: "Offer Letter",
        documentReference: "",
        documentDigestInput: "",
        notes: "",
      });
      showToast("Documentation attached. Validate it before activating approval.");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleValidateDocument = async (
    documentId: string,
    validationStatus: "Validated" | "Rejected"
  ) => {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/hrms/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, validationStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Document validation failed");

      showToast(`Document marked ${validationStatus}.`);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleApprovalUpdate = async (
    targetType: "employee" | "offer_letter",
    targetId: string,
    verificationStatus: "Approved" | "Rejected" | "Revoked"
  ) => {
    setErrorMsg(null);
    const endpoint =
      targetType === "employee"
        ? "/api/hrms/employees"
        : "/api/hrms/offer-letters";
    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId, verificationStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Approval update failed");

      showToast(`Verification status updated to ${verificationStatus}.`);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCreateVerifier = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch("/api/hrms/verifiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(verifierForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create verifier");

      setIssuedTokenBanner(json.data.plaintextToken);
      setIsVerifierModalOpen(false);
      setVerifierForm({ organizationName: "", verifierEmail: "" });
      showToast("Authorized verifier access token issued.");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleRevokeVerifier = async (id: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/hrms/verifiers?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to revoke verifier");
      showToast("Verifier access token revoked.");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-black px-4 py-3 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-black" />
              HRMS Employee &amp; Offer Verification Database
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-[10px] font-mono text-neutral-700 border border-neutral-200">
              {backendMode}
            </span>
          </div>
          <p className="text-xs text-neutral-500">
            Manage employee onboarding, offer letter registry, document validation gates, HR approval, verifier access keys, and audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/verify-employee"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Verifier Portal
          </Link>
          <button
            type="button"
            onClick={() => setIsEmpModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-black px-3.5 py-2 text-xs font-bold text-white hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Onboard Employee
          </button>
          <button
            type="button"
            onClick={() => setIsOfferModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Register Offer Letter
          </button>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 p-2 text-neutral-600 hover:bg-neutral-50"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {issuedTokenBanner && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <strong>Copy Verifier Access Token Now (shown once):</strong>{" "}
            <code className="ml-1 font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
              {issuedTokenBanner}
            </code>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(issuedTokenBanner);
              showToast("Token copied to clipboard.");
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Token
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
        {[
          { id: "employees", label: `Employees (${employees.length})`, icon: Users },
          { id: "offers", label: `Offer Letters (${offerLetters.length})`, icon: FileText },
          { id: "verifiers", label: `Authorized Verifiers (${verifiers.length})`, icon: KeyRound },
          { id: "audit", label: `Audit Logs (${auditLogs.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id as SubView)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                subView === tab.id
                  ? "bg-black text-white"
                  : "bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">
          Loading HRMS database records...
        </div>
      ) : null}

      {/* EMPLOYEES SUB-VIEW */}
      {!loading && subView === "employees" && (
        <div className="space-y-4">
          {employees.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-xs text-neutral-500">
              No employee records onboarded yet. Click &ldquo;Onboard Employee&rdquo; to create a record in Pending status, attach employment documentation, validate it, and then approve.
            </div>
          ) : (
            employees.map((emp) => {
              const empDocs = documents.filter(
                (d) => d.targetType === "employee" && d.targetId === emp.id
              );
              return (
                <div
                  key={emp.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-neutral-100 px-2 py-0.5 rounded">
                          ID: {emp.employeeId}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            emp.verificationStatus === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : emp.verificationStatus === "Rejected" ||
                                emp.verificationStatus === "Revoked"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {emp.verificationStatus}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            emp.documentValidated
                              ? "bg-blue-100 text-blue-800"
                              : "bg-neutral-100 text-neutral-600"
                          }`}
                        >
                          {emp.documentValidated
                            ? "Docs Validated"
                            : "Docs Pending"}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-neutral-900 mt-1">
                        {emp.fullName} — {emp.designation}
                      </h3>
                      <p className="text-xs text-neutral-500">
                        {emp.department} · {emp.workLocation} · {emp.legalEntity} · DOJ:{" "}
                        {emp.reportedDateOfJoining} ({emp.employmentType} /{" "}
                        {emp.employmentStatus})
                      </p>
                      <p className="text-[11px] font-mono text-neutral-400 mt-1">
                        Created: {emp.createdAt}
                        {emp.hrApprovedAt ? ` · HR Approved: ${emp.hrApprovedAt}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDocModalTarget({
                            targetType: "employee",
                            targetId: emp.id,
                            label: `${emp.fullName} (${emp.employeeId})`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Attach Doc
                      </button>

                      {emp.verificationStatus !== "Approved" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleApprovalUpdate("employee", emp.id, "Approved")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}

                      {emp.verificationStatus === "Approved" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleApprovalUpdate("employee", emp.id, "Revoked")
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Attached Documents */}
                  {empDocs.length > 0 && (
                    <div className="border-t border-neutral-100 pt-3 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Attached Employment Documentation
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {empDocs.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-neutral-900">
                                {doc.documentType} ({doc.documentReference})
                              </div>
                              <div className="text-[10px] font-mono text-neutral-500">
                                SHA-256: {doc.sha256Checksum.slice(0, 16)}... ·{" "}
                                {doc.validationStatus}
                              </div>
                            </div>
                            {doc.validationStatus !== "Validated" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleValidateDocument(doc.id, "Validated")
                                }
                                className="rounded bg-black px-2.5 py-1 text-[11px] font-bold text-white hover:bg-neutral-800"
                              >
                                Validate
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* OFFER LETTERS SUB-VIEW */}
      {!loading && subView === "offers" && (
        <div className="space-y-4">
          {offerLetters.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-xs text-neutral-500">
              No offer letters registered yet. Click &ldquo;Register Offer Letter&rdquo; to add one.
            </div>
          ) : (
            offerLetters.map((offer) => {
              const offerDocs = documents.filter(
                (d) =>
                  d.targetType === "offer_letter" && d.targetId === offer.id
              );
              return (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-neutral-100 px-2 py-0.5 rounded">
                          REF: {offer.offerReferenceNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            offer.verificationStatus === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {offer.verificationStatus}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            offer.documentValidated
                              ? "bg-blue-100 text-blue-800"
                              : "bg-neutral-100 text-neutral-600"
                          }`}
                        >
                          {offer.documentValidated
                            ? "Offer Doc Validated"
                            : "Doc Pending"}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-neutral-900 mt-1">
                        {offer.candidateName} — {offer.designation}
                      </h3>
                      <p className="text-xs text-neutral-500">
                        {offer.department} · {offer.workLocation} ·{" "}
                        {offer.legalEntity} · Issued: {offer.issuanceDate} ·
                        Proposed DOJ: {offer.proposedDateOfJoining}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDocModalTarget({
                            targetType: "offer_letter",
                            targetId: offer.id,
                            label: `${offer.candidateName} (${offer.offerReferenceNumber})`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Attach Doc
                      </button>

                      {offer.verificationStatus !== "Approved" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleApprovalUpdate(
                              "offer_letter",
                              offer.id,
                              "Approved"
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve Offer
                        </button>
                      )}
                    </div>
                  </div>

                  {offerDocs.length > 0 && (
                    <div className="border-t border-neutral-100 pt-3 space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {offerDocs.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-neutral-900">
                                {doc.documentType} ({doc.documentReference})
                              </div>
                              <div className="text-[10px] font-mono text-neutral-500">
                                {doc.validationStatus}
                              </div>
                            </div>
                            {doc.validationStatus !== "Validated" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleValidateDocument(doc.id, "Validated")
                                }
                                className="rounded bg-black px-2.5 py-1 text-[11px] font-bold text-white hover:bg-neutral-800"
                              >
                                Validate
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* AUTHORIZED VERIFIERS SUB-VIEW */}
      {!loading && subView === "verifiers" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsVerifierModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-black px-3.5 py-2 text-xs font-bold text-white hover:bg-neutral-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Issue Verifier Access Token
            </button>
          </div>
          {verifiers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-xs text-neutral-500">
              No external background-check verifier tokens issued yet.
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                  <tr>
                    <th className="p-3">Organization</th>
                    <th className="p-3">Verifier Email</th>
                    <th className="p-3">Token Prefix</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {verifiers.map((v) => (
                    <tr key={v.id}>
                      <td className="p-3 font-semibold text-neutral-900">
                        {v.organizationName}
                      </td>
                      <td className="p-3 text-neutral-600">{v.verifierEmail}</td>
                      <td className="p-3 font-mono text-neutral-500">
                        {v.tokenPrefix}...
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            v.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-neutral-100 text-neutral-500"
                          }`}
                        >
                          {v.isActive ? "Active" : "Revoked"}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {v.isActive && (
                          <button
                            type="button"
                            onClick={() => handleRevokeVerifier(v.id)}
                            className="text-rose-600 font-semibold hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* AUDIT LOGS SUB-VIEW */}
      {!loading && subView === "audit" && (
        <div className="rounded-2xl border border-neutral-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Event</th>
                <th className="p-3">Target</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Consent</th>
                <th className="p-3">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-neutral-500">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 font-mono text-[11px] text-neutral-500">
                      {log.createdAt}
                    </td>
                    <td className="p-3 font-semibold text-neutral-900">
                      {log.eventType}
                    </td>
                    <td className="p-3 font-mono text-neutral-700">
                      {log.targetType}:{log.targetIdentifier}
                    </td>
                    <td className="p-3 text-neutral-600">
                      {log.actorIdentifier} ({log.actorRole})
                    </td>
                    <td className="p-3">
                      {log.consentConfirmed ? "Yes" : "N/A"}
                    </td>
                    <td className="p-3 font-semibold">{log.outcome}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ONBOARD EMPLOYEE MODAL */}
      <Dialog
        open={isEmpModalOpen}
        onOpenChange={(open) => !open && setIsEmpModalOpen(false)}
        title="Onboard Employee Record (Starts as Pending)"
      >
        <form onSubmit={handleCreateEmployee} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Employee ID *</label>
              <input
                required
                value={empForm.employeeId}
                onChange={(e) =>
                  setEmpForm({ ...empForm, employeeId: e.target.value })
                }
                placeholder="876459390"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Full Name *</label>
              <input
                required
                value={empForm.fullName}
                onChange={(e) =>
                  setEmpForm({ ...empForm, fullName: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Designation *</label>
              <input
                required
                value={empForm.designation}
                onChange={(e) =>
                  setEmpForm({ ...empForm, designation: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Department *</label>
              <input
                required
                value={empForm.department}
                onChange={(e) =>
                  setEmpForm({ ...empForm, department: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Work Location *</label>
              <input
                required
                value={empForm.workLocation}
                onChange={(e) =>
                  setEmpForm({ ...empForm, workLocation: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Registered Legal Entity *
              </label>
              <input
                required
                value={empForm.legalEntity}
                onChange={(e) =>
                  setEmpForm({ ...empForm, legalEntity: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Reported Date of Joining *
              </label>
              <input
                type="date"
                required
                value={empForm.reportedDateOfJoining}
                onChange={(e) =>
                  setEmpForm({
                    ...empForm,
                    reportedDateOfJoining: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Employment Type
              </label>
              <select
                value={empForm.employmentType}
                onChange={(e) =>
                  setEmpForm({
                    ...empForm,
                    employmentType: e.target.value as any,
                  })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
          </div>
          <p className="text-[11px] text-neutral-500">
            Records always start as <strong>Pending</strong> with a server-generated creation timestamp. Verification requires validated employment documentation and HR approval.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEmpModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-black px-4 py-2 font-bold text-white"
            >
              Create Record
            </button>
          </div>
        </form>
      </Dialog>

      {/* REGISTER OFFER LETTER MODAL */}
      <Dialog
        open={isOfferModalOpen}
        onOpenChange={(open) => !open && setIsOfferModalOpen(false)}
        title="Register Offer Letter (Starts as Pending)"
      >
        <form onSubmit={handleCreateOffer} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">
                Offer Reference Number *
              </label>
              <input
                required
                value={offerForm.offerReferenceNumber}
                onChange={(e) =>
                  setOfferForm({
                    ...offerForm,
                    offerReferenceNumber: e.target.value,
                  })
                }
                placeholder="OL-2026-001"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Linked Employee ID (Optional)
              </label>
              <input
                value={offerForm.employeeId}
                onChange={(e) =>
                  setOfferForm({
                    ...offerForm,
                    employeeId: e.target.value,
                  })
                }
                placeholder="e.g. 876459390"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Candidate Name *
              </label>
              <input
                required
                value={offerForm.candidateName}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, candidateName: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Designation *</label>
              <input
                required
                value={offerForm.designation}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, designation: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Department *</label>
              <input
                required
                value={offerForm.department}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, department: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Work Location *</label>
              <input
                required
                value={offerForm.workLocation}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, workLocation: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Legal Entity *</label>
              <input
                required
                value={offerForm.legalEntity}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, legalEntity: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Issuance Date *
              </label>
              <input
                type="date"
                required
                value={offerForm.issuanceDate}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, issuanceDate: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Proposed Joining Date *
              </label>
              <input
                type="date"
                required
                value={offerForm.proposedDateOfJoining}
                onChange={(e) =>
                  setOfferForm({
                    ...offerForm,
                    proposedDateOfJoining: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">
                Signed Offer Letter Digest / Summary *
              </label>
              <textarea
                required
                rows={2}
                value={offerForm.documentContentSummary}
                onChange={(e) =>
                  setOfferForm({
                    ...offerForm,
                    documentContentSummary: e.target.value,
                  })
                }
                placeholder="Enter offer metadata or signed document hash details..."
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsOfferModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-black px-4 py-2 font-bold text-white"
            >
              Register Offer
            </button>
          </div>
        </form>
      </Dialog>

      {/* ATTACH DOCUMENT MODAL */}
      <Dialog
        open={Boolean(docModalTarget)}
        onOpenChange={(open) => !open && setDocModalTarget(null)}
        title={`Attach Documentation — ${docModalTarget?.label || ""}`}
      >
        <form onSubmit={handleAttachDocument} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Document Type *</label>
            <select
              value={docForm.documentType}
              onChange={(e) =>
                setDocForm({ ...docForm, documentType: e.target.value as any })
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2"
            >
              <option value="Offer Letter">Offer Letter</option>
              <option value="Appointment Letter">Appointment Letter</option>
              <option value="Experience Letter">Experience Letter</option>
              <option value="Payslip Reference">Payslip Reference</option>
              <option value="HR Approval Memo">HR Approval Memo</option>
              <option value="ID Verification">ID Verification</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Document Reference Number *
            </label>
            <input
              required
              value={docForm.documentReference}
              onChange={(e) =>
                setDocForm({ ...docForm, documentReference: e.target.value })
              }
              placeholder="DOC-2026-8841"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Document File Digest / Checksum Input *
            </label>
            <textarea
              required
              rows={2}
              value={docForm.documentDigestInput}
              onChange={(e) =>
                setDocForm({ ...docForm, documentDigestInput: e.target.value })
              }
              placeholder="Paste file SHA-256 or signed verification metadata..."
              className="w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDocModalTarget(null)}
              className="rounded-lg border border-neutral-300 px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-black px-4 py-2 font-bold text-white"
            >
              Attach Document
            </button>
          </div>
        </form>
      </Dialog>

      {/* ISSUE VERIFIER MODAL */}
      <Dialog
        open={isVerifierModalOpen}
        onOpenChange={(open) => !open && setIsVerifierModalOpen(false)}
        title="Issue Authorized Verifier Access Token"
      >
        <form onSubmit={handleCreateVerifier} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              Verifying Organization *
            </label>
            <input
              required
              value={verifierForm.organizationName}
              onChange={(e) =>
                setVerifierForm({
                  ...verifierForm,
                  organizationName: e.target.value,
                })
              }
              placeholder="e.g. AuthBridge Background Screening"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Authorized Verifier Email *
            </label>
            <input
              type="email"
              required
              value={verifierForm.verifierEmail}
              onChange={(e) =>
                setVerifierForm({
                  ...verifierForm,
                  verifierEmail: e.target.value,
                })
              }
              placeholder="verify@organization.com"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsVerifierModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-black px-4 py-2 font-bold text-white"
            >
              Generate Token
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
