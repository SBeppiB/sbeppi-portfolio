import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, type FullSlug } from "@quartz-community/utils"

interface HeroCta {
  label: string
  slug: string
}

interface HeroData {
  index?: string
  eyebrow?: string
  name?: string
  roles?: string[]
  summary?: string
  tagline?: string
  primaryCta?: HeroCta
  secondaryCta?: HeroCta
  visualCaption?: string
}

const DEFAULT_ROLES = ["Writer", "Game Designer", "Animator", "Artist"]

/**
 * Editorial landing section. All copy comes from `hero:` frontmatter in
 * `content/index.md`, so it stays editable without touching TSX.
 */
export default (() => {
  const Hero: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
    const raw = (fileData?.frontmatter?.hero ?? {}) as HeroData
    const slug = (fileData?.slug ?? "index") as FullSlug
    const index = raw.index ?? "01 / Introduction"
    const eyebrow = raw.eyebrow ?? "Portfolio — 2026"
    const name = raw.name ?? "SBeppi"
    const roles = raw.roles?.length ? raw.roles : DEFAULT_ROLES
    const summary =
      raw.summary ??
      raw.tagline ??
      "I work across writing, game design, animation and art. Replace this introduction in content/index.md."
    const primary = raw.primaryCta ?? { label: "See selected work", slug: "projects/index" }
    const secondary = raw.secondaryCta ?? { label: "About me", slug: "about" }
    const visualCaption = raw.visualCaption ?? "selected work / 2026"

    // One CSS keyframe per possible role count (sb-role-2 … sb-role-8),
    // defined in _hero.scss. Duration scales with the number of roles.
    const keyframeCount = Math.min(Math.max(roles.length, 2), 8)
    const roleDuration = roles.length * 2.4
    const longestRole = roles.reduce((max, role) => Math.max(max, role.length), 0)

    return (
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero__inner">
          <div class="hero__copy">
            <p class="hero__index">{index}</p>
            <p class="hero__eyebrow">
              <span class="hero__eyebrow-rule" aria-hidden="true" />
              {eyebrow}
            </p>
            <h1 class="hero__title" id="hero-title">
              <span class="hero__title-small">I'm</span>
              <span class="hero__name">{name}</span>
            </h1>
            <p class="hero__roles" aria-label={`Areas of work: ${roles.join(", ")}`}>
              <span class="hero__roles-static">A </span>
              <span
                class="hero__roles-rotator"
                style={{ width: `${Math.min(Math.max(longestRole + 2, 11), 20)}ch` }}
              >
                {roles.length === 1 ? (
                  <span class="hero__role is-static">{roles[0]}</span>
                ) : (
                  roles.map((role, index) => (
                    <span
                      class="hero__role"
                      style={{
                        animationName: `sb-role-${keyframeCount}`,
                        animationDuration: `${roleDuration}s`,
                        animationDelay: `${index * 2.4 - 2.4}s`,
                      }}
                      aria-hidden={index > 0 ? "true" : undefined}
                    >
                      {role}
                    </span>
                  ))
                )}
              </span>
            </p>
            <p class="hero__summary">{summary}</p>
            <div class="hero__actions">
              <a
                class="text-link text-link--large"
                href={resolveRelative(slug, primary.slug as FullSlug)}
              >
                {primary.label}
                <span class="text-link__arrow" aria-hidden="true">
                  →
                </span>
              </a>
              <a
                class="text-link text-link--muted"
                href={resolveRelative(slug, secondary.slug as FullSlug)}
              >
                {secondary.label}
              </a>
            </div>
          </div>

          <div class="hero__aside" aria-hidden="true">
            <div class="hero__frame">
              <span class="hero__frame-corner hero__frame-corner--tl" />
              <span class="hero__frame-corner hero__frame-corner--tr" />
              <span class="hero__frame-corner hero__frame-corner--bl" />
              <span class="hero__frame-corner hero__frame-corner--br" />
              <span class="hero__frame-mark">{name.charAt(0)}</span>
              <span class="hero__frame-vertical">writer · designer · animator · artist</span>
              <span class="hero__frame-index">01 — 04</span>
            </div>
            <div class="hero__caption">
              <span class="hero__caption-rule" />
              <span>{visualCaption}</span>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return Hero
}) satisfies QuartzComponentConstructor
