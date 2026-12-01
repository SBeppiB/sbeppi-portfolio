/**
 * Ambient typings for the community plugins' `/components` subpath exports.
 *
 * This project uses TypeScript's legacy `node` module resolution (needed by a
 * couple of upstream imports). That resolver does not read `exports` maps, so
 * it cannot find the `.d.ts` files shipped beside those subpaths. The runtime
 * imports are correct — these declarations only describe them to `tsc`.
 */
declare module "@quartz-community/search/components" {
  import type { QuartzComponent } from "../components/types"
  export const Search: (opts?: Record<string, unknown>) => QuartzComponent
}

declare module "@quartz-community/darkmode/components" {
  import type { QuartzComponent } from "../components/types"
  export const Darkmode: () => QuartzComponent
}

declare module "@quartz-community/article-title/components" {
  import type { QuartzComponent } from "../components/types"
  export const ArticleTitle: () => QuartzComponent
}
