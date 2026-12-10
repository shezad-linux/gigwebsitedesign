import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/server";
import { getClientIp } from "@/lib/rate-limit";
import {
  HrmsConflictError,
  HrmsNotFoundError,
  HrmsValidationError,
} from "./repository";

export async function requireHrmsAdmin(request: Request) {
  const auth = await verifyAdminSession(["admin", "reviewer"]);
  if (!auth.authorized || !auth.user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: auth.reason || "Unauthorized HR/Admin session required." },
        { status: auth.user ? 403 : 401 }
      ),
    };
  }

  return {
    ok: true as const,
    actor: {
      email: auth.user.email || auth.user.id,
      role: auth.role || "admin",
      ipAddress: getClientIp(request),
    },
  };
}

export function handleHrmsError(error: unknown, fallbackMessage: string) {
  if (
    error instanceof HrmsConflictError ||
    error instanceof HrmsValidationError ||
    error instanceof HrmsNotFoundError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  const message = error instanceof Error ? error.message : fallbackMessage;
  return NextResponse.json({ error: message || fallbackMessage }, { status: 500 });
}
