import { NextRequest, NextResponse } from "next/server";
import {
  addAndOptionallyValidateDocument,
  validateEmploymentDocument,
} from "@/lib/hrms/repository";
import {
  hrmsDocumentCreateSchema,
  hrmsDocumentValidateSchema,
} from "@/lib/hrms/validation";
import { handleHrmsError, requireHrmsAdmin } from "@/lib/hrms/api-helpers";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = hrmsDocumentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const doc = await addAndOptionallyValidateDocument(parsed.data, auth.actor);
    return NextResponse.json({ success: true, data: doc }, { status: 201 });
  } catch (error) {
    return handleHrmsError(error, "Failed to attach employment document");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = hrmsDocumentValidateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await validateEmploymentDocument(parsed.data, auth.actor);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleHrmsError(error, "Failed to validate employment document");
  }
}
