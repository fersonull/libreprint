import { SHOPS } from "../../shops";

// The list as last deployed, so a page left open can tell that it has changed.
export const dynamic = "force-static";

export function GET() {
  return Response.json(SHOPS);
}
