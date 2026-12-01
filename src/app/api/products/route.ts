import { queryProducts } from "@/lib/catalog";
import { ok, parseProductQuery } from "@/lib/api-utils";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const result = await queryProducts(parseProductQuery(sp));
  return ok(result);
}
