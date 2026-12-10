import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyAdminSession } from "@/lib/supabase/server";
import {
  executeVerificationLookup,
  logSecurityEvent,
  verifyVerifierToken,
} from "@/lib/hrms/repository";
import { hrmsVerificationSearchSchema } from "@/lib/hrms/validation";
import { handleHrmsError } from "@/lib/hrms/api-helpers";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ipAddress = getClientIp(request);

  try {
    // 1. Rate limiting (15 verification searches per minute per IP)
    const rateResult = checkRateLimit(`hrms_verify:${ipAddress}`, {
      interval: 60_000,
      uniqueTokenPerInterval: 15,
    });

    if (!rateResult.success) {
      await logSecurityEvent({
        eventType: "RATE_LIMIT_EXCEEDED",
        targetType: "system",
        targetIdentifier: "hrms_verify",
        actorRole: "verifier",
        actorIdentifier: ipAddress,
        consentConfirmed: false,
        outcome: "Rate Limited",
        ipAddress,
        details: { limit: rateResult.limit, reset: rateResult.reset },
      });

      return NextResponse.json(
        {
          error: "Too many verification attempts. Please try again later.",
          retryAfter: rateResult.reset,
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": String(rateResult.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rateResult.reset),
          },
        }
      );
    }

    // 2. Parse & validate payload including mandatory employeeConsent === true
    const body = await request.json();
    const parsed = hrmsVerificationSearchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // 3. Access Control: Require valid Verifier Token OR active HR Admin/Reviewer session
    const headerToken = request.headers.get("x-verifier-token") || "";
    const providedToken = (headerToken || input.verifierToken || "").trim();

    let actorRole = "authorized_verifier";
    let isAuthorized = false;

    if (providedToken) {
      const tokenCheck = await verifyVerifierToken(providedToken);
      if (tokenCheck.authorized) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      const adminAuth = await verifyAdminSession(["admin", "reviewer"]);
      if (adminAuth.authorized && adminAuth.user) {
        isAuthorized = true;
        actorRole = adminAuth.role || "admin";
      }
    }

    if (!isAuthorized) {
      await logSecurityEvent({
        eventType: "ACCESS_DENIED",
        targetType: input.targetType,
        targetIdentifier: input.identifier,
        actorRole: "unauthorized_verifier",
        actorIdentifier: input.verifierEmail.toLowerCase(),
        consentConfirmed: input.employeeConsent,
        outcome: "Denied",
        ipAddress,
        details: {
          verifierOrganization: input.verifierOrganization,
          reason: "Missing or invalid verifier access token / HR session",
        },
      });

      return NextResponse.json(
        {
          error:
            "Access denied. A valid HR-issued Verifier Access Token or authenticated HR Admin session is required.",
        },
        { status: 403 }
      );
    }

    // 4. Perform lookup returning ONLY approved, non-confidential details
    const result = await executeVerificationLookup({
      targetType: input.targetType,
      identifier: input.identifier,
      verifierName: input.verifierName,
      verifierEmail: input.verifierEmail,
      verifierOrganization: input.verifierOrganization,
      consentReference: input.consentReference,
      employeeConsent: input.employeeConsent,
      actorRole,
      ipAddress,
    });

    if (!result.verified) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          status: "Record Not Found",
          verifiedAt: result.verifiedAt,
          error:
            "No approved and document-validated record was found for this identifier.",
        },
        {
          status: 404,
          headers: {
            "X-RateLimit-Limit": String(rateResult.limit),
            "X-RateLimit-Remaining": String(rateResult.remaining),
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        verified: true,
        status: "Verified",
        verifiedAt: result.verifiedAt,
        data: result.data,
      },
      {
        status: 200,
        headers: {
          "X-RateLimit-Limit": String(rateResult.limit),
          "X-RateLimit-Remaining": String(rateResult.remaining),
        },
      }
    );
  } catch (error) {
    return handleHrmsError(error, "Failed to verify record");
  }
}
