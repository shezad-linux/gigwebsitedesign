/**
 * HRMS Employee & Offer Letter Verification Database Test Suite
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

describe("HRMS Employee & Offer Letter Verification Architecture", () => {
  test("Supabase schema & migration define all 7 HRMS tables with RLS and integrity constraints", () => {
    const schemaPath = path.join(ROOT, "supabase", "hrms_verification_schema.sql");
    const migrationPath = path.join(
      ROOT,
      "supabase",
      "migrations",
      "20261210023000_hrms_verification.sql"
    );

    assert.equal(fs.existsSync(schemaPath), true, "hrms_verification_schema.sql must exist");
    assert.equal(fs.existsSync(migrationPath), true, "timestamped migration must exist");

    const sql = fs.readFileSync(schemaPath, "utf8");

    const requiredTables = [
      "public.hrms_employees",
      "public.hrms_employee_confidential",
      "public.hrms_offer_letters",
      "public.hrms_employment_documents",
      "public.hrms_authorized_verifiers",
      "public.hrms_verification_consents",
      "public.hrms_audit_logs",
    ];

    for (const table of requiredTables) {
      assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`), `Missing table ${table}`);
      assert.ok(
        sql.includes(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`),
        `RLS not enabled on ${table}`
      );
    }

    assert.ok(sql.includes("employee_id TEXT NOT NULL UNIQUE"), "Duplicate employee_id prevention required");
    assert.ok(
      sql.includes("offer_reference_number TEXT NOT NULL UNIQUE"),
      "Duplicate offer_reference_number prevention required"
    );
    assert.ok(
      sql.includes("CHECK (verification_status <> 'Approved' OR (document_validated = true AND hr_approved_at IS NOT NULL))"),
      "DB check constraint must require validated documentation & approval timestamp before Approved status"
    );
  });

  test("No fabricated or backdated Approved employee records are pre-seeded in repository", () => {
    const schemaSql = fs.readFileSync(
      path.join(ROOT, "supabase", "hrms_verification_schema.sql"),
      "utf8"
    );
    const repoSource = fs.readFileSync(
      path.join(ROOT, "lib", "hrms", "repository.ts"),
      "utf8"
    );

    assert.equal(schemaSql.includes("876459390"), false, "Must not seed hardcoded employee ID");
    assert.equal(repoSource.includes("876459390"), false, "Must not hardcode employee ID in repository");
    assert.equal(
      repoSource.includes("Md Shezad Ansari"),
      false,
      "Must not hardcode unverified employee name in repository"
    );
  });

  test("Verification projection explicitly excludes confidential fields (CTC, PAN, bank account)", () => {
    const repoSource = fs.readFileSync(
      path.join(ROOT, "lib", "hrms", "repository.ts"),
      "utf8"
    );
    const verifyRoute = fs.readFileSync(
      path.join(ROOT, "app", "api", "hrms", "verify", "route.ts"),
      "utf8"
    );

    assert.ok(repoSource.includes("confidentialFieldsExcluded: true"));
    assert.ok(!repoSource.includes("toApprovedEmployeeView") || !repoSource.split("toApprovedEmployeeView")[1].split("export function toApprovedOfferView")[0].includes("ctcAnnual"));
    assert.ok(!repoSource.split("toApprovedEmployeeView")[1].split("export function toApprovedOfferView")[0].includes("panMasked"));
    assert.ok(!repoSource.split("toApprovedEmployeeView")[1].split("export function toApprovedOfferView")[0].includes("bankAccountMasked"));
    assert.ok(verifyRoute.includes("checkRateLimit"), "Verify route must enforce rate limiting");
    assert.ok(verifyRoute.includes("verifyVerifierToken"), "Verify route must enforce verifier token access control");
  });

  test("Employee & Offer Letter UI routes and Admin HR Tab exist and are wired", () => {
    const verifyPagePath = path.join(ROOT, "app", "verify-employee", "page.tsx");
    const adminTabPath = path.join(ROOT, "components", "admin", "HrmsVerificationTab.tsx");
    const adminPagePath = path.join(ROOT, "app", "admin", "(dashboard)", "page.tsx");

    assert.equal(fs.existsSync(verifyPagePath), true);
    assert.equal(fs.existsSync(adminTabPath), true);

    const verifyPage = fs.readFileSync(verifyPagePath, "utf8");
    assert.ok(verifyPage.includes("offer_letter"), "UI must support offer letter verification");
    assert.ok(verifyPage.includes("Offer Letter Verification (by Employee ID)"), "UI must include dedicated Offer Letter Verification section asking for Employee ID");
    assert.ok(verifyPage.includes("Open to All Visitors"), "Offer Letter Verification section must allow all visitors by default");
    assert.ok(verifyPage.includes("employeeConsent"), "UI must require explicit employee consent for employee verification");

    const repoSource = fs.readFileSync(path.join(ROOT, "lib", "hrms", "repository.ts"), "utf8");
    assert.ok(repoSource.includes('ilike("employee_id", normalizedId)'), "Supabase offer verification must support Employee ID lookup");

    const adminPage = fs.readFileSync(adminPagePath, "utf8");
    assert.ok(adminPage.includes("HrmsVerificationTab"), "Admin page must mount HrmsVerificationTab");
  });
});
