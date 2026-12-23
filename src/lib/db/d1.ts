import { env } from "cloudflare:workers";
import type { Database } from "./engine";
import type { Row } from "./query";

/** The D1 binding behind the small interface the query engine needs. */
export const d1: Database = {
  async all(sql, params) {
    const { results } = await env.DB.prepare(sql).bind(...params).all<Row>();
    return results;
  },
};
