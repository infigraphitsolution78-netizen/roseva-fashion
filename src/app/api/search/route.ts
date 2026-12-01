import { searchSuggest } from "@/lib/catalog";
import { ok } from "@/lib/api-utils";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return ok(await searchSuggest(q));
}
