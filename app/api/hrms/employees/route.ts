import { NextRequest, NextResponse } from "next/server";
import {
  createEmployeeRecord,
  listHrmsDashboardData,
  updateRecordVerificationStatus,
} from "@/lib/hrms/repository";
import {
  hrmsApprovalSchema,
  hrmsEmployeeCreateSchema,
} from "@/lib/hrms/validation";
import { handleHrmsError, requireHrmsAdmin } from "@/lib/hrms/api-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const data = await listHrmsDashboardData();
    return NextResponse.json({ success: true, ...data });
  } catch (error) {
    return handleHrmsError(error, "Failed to load HRMS records");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = hrmsEmployeeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const created = await createEmployeeRecord(parsed.data, auth.actor);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleHrmsError(error, "Failed to create employee record");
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
      "employee",
      parsed.data,
      auth.actor
    );
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleHrmsError(error, "Failed to update employee verification status");
  }
}
