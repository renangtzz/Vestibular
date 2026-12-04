import type { MetadataRoute } from "next";

/** Site pessoal: nada deve aparecer em buscadores. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
