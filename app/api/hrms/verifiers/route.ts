import { NextRequest, NextResponse } from "next/server";
import {
  createAuthorizedVerifier,
  revokeAuthorizedVerifier,
} from "@/lib/hrms/repository";
import { hrmsCreateVerifierSchema } from "@/lib/hrms/validation";
import { handleHrmsError, requireHrmsAdmin } from "@/lib/hrms/api-helpers";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = hrmsCreateVerifierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await createAuthorizedVerifier(parsed.data, auth.actor);
    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    return handleHrmsError(error, "Failed to create authorized verifier");
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireHrmsAdmin(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Verifier ID is required" }, { status: 400 });
    }

    await revokeAuthorizedVerifier(id, auth.actor);
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleHrmsError(error, "Failed to revoke authorized verifier");
  }
}
