import { NextResponse, type NextRequest } from "next/server";
import { listPublicQueue } from "@/features/staff/server";

/** The masked public board, for the customer site; /queue renders the same data on this app. */
export function GET(request: NextRequest) {
  const page = Number.parseInt(request.nextUrl.searchParams.get("page") ?? "", 10);
  return NextResponse.json(listPublicQueue({ page: page > 0 ? page : 1 }));
}
