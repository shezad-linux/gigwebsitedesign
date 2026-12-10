import { NextRequest, NextResponse } from "next/server";
import {
  createOfferLetterRecord,
  updateRecordVerificationStatus,
} from "@/lib/hrms/repository";
import {
  hrmsApprovalSchema,
  hrmsOfferLetterCreateSchema,
} from "@/lib/hrms/validation";
import { handleHrmsError, requireHrmsAdmin } from "@/lib/hrms/api-helpers";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = hrmsOfferLetterCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const created = await createOfferLetterRecord(parsed.data, auth.actor);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleHrmsError(error, "Failed to register offer letter");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = hrmsApprovalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await updateRecordVerificationStatus(
      "offer_letter",
      parsed.data,
      auth.actor
    );
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleHrmsError(error, "Failed to update offer letter verification status");
  }
}
