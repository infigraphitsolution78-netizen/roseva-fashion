import { cachedProducts } from "@/lib/cached";
import { ok, parseProductQuery } from "@/lib/api-utils";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const result = await cachedProducts(parseProductQuery(sp));
  return ok(result);
}
