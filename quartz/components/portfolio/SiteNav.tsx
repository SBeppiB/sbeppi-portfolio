import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, simplifySlug, type FullSlug } from "@quartz-community/utils"
import { Search } from "@quartz-community/search/components"
import { Darkmode } from "@quartz-community/darkmode/components"

export interface NavLink {
  label: string
  slug: string
}

export interface SiteNavOptions {
  brand?: string
  monogram?: string
  links?: NavLink[]
  cta?: NavLink
}

const defaultLinks: NavLink[] = [
  { label: "Work", slug: "projects/index" },
  { label: "Writing", slug: "writing" },
  { label: "Game Design", slug: "game-design" },
  { label: "Animation & Art", slug: "animation-art" },
  { label: "About", slug: "about" },
]

const defaultCta: NavLink = { label: "Contact", slug: "contact" }

/**
 * The site's primary navigation. It owns the header slot so the default
 * Quartz header chrome is not rendered. Search and Darkmode are reused from
 * their official community components so their script/CSS collection stays
 * intact, while the bar itself is fully custom.
 */
export default ((opts?: SiteNavOptions) => {
  const options: Required<SiteNavOptions> = {
    brand: "SBeppi",
    monogram: "S",
    links: defaultLinks,
    cta: defaultCta,
    ...opts,
  }

  // Community components use their own (structurally different) prop types;
  // cast to the local component type so they can be composed in JSX here.
  const SearchComponent = Search() as unknown as QuartzComponent
  const DarkmodeComponent = Darkmode() as unknown as QuartzComponent

  const SiteNav: QuartzComponent = (props: QuartzComponentProps) => {
    const { fileData } = props
    const rawSlug = (fileData?.slug ?? "index") as FullSlug
    const currentSlug = simplifySlug(rawSlug)

    return (
      <nav class="site-nav" aria-label="Primary">
        <div class="site-nav__inner">
          <a
            class="site-nav__brand"
            href={resolveRelative(rawSlug, "index" as FullSlug)}
            aria-label={`${options.brand} — home`}
          >
            <span class="site-nav__mark" aria-hidden="true">
              {options.monogram}
            </span>
            <span class="site-nav__brand-text">{options.brand}</span>
            <span class="site-nav__brand-role">writer · designer · artist</span>
          </a>

          <button
            class="site-nav__toggle"
            type="button"
            data-nav-toggle
            aria-label="Toggle navigation"
            aria-expanded="false"
            aria-controls="site-nav-links"
          >
            <span class="site-nav__toggle-bar" />
            <span class="site-nav__toggle-bar" />
            <span class="site-nav__toggle-bar" />
          </button>

          <div class="site-nav__links" id="site-nav-links">
            {options.links.map((link) => {
              const active = simplifySlug(link.slug as FullSlug) === currentSlug
              return (
                <a
                  class={`site-nav__link${active ? " is-active" : ""}`}
                  href={resolveRelative(rawSlug, link.slug as FullSlug)}
                  aria-current={active ? "page" : undefined}
                >
                  {link.label}
                </a>
              )
            })}
            <a
              class={`site-nav__cta${simplifySlug(options.cta.slug as FullSlug) === currentSlug ? " is-active" : ""}`}
              href={resolveRelative(rawSlug, options.cta.slug as FullSlug)}
            >
              {options.cta.label}
            </a>
          </div>

          <div class="site-nav__controls">
            <SearchComponent {...props} />
            <DarkmodeComponent {...props} />
          </div>
        </div>
      </nav>
    )
  }

  /**
   * Dark is the intended atmosphere for this portfolio. The community
   * darkmode script reads localStorage on load; setting it to dark on the
   * very first visit (and only then) keeps the toggle fully functional while
   * making dark the default. This script is collected after the darkmode
   * script, so its attribute write wins on first paint.
   */
  SiteNav.beforeDOMLoaded = `
    try {
      if (localStorage.getItem('theme') === null) {
        localStorage.setItem('theme', 'dark');
        document.documentElement.setAttribute('saved-theme', 'dark');
      }
    } catch (e) {}
  `

  // Event delegation on `document` survives Quartz's SPA body morphing, so the
  // toggle keeps working after client-side navigation without re-binding.
  SiteNav.afterDOMLoaded = `
    if (!window.__sbeppiNavReady) {
      window.__sbeppiNavReady = true
      document.addEventListener('click', function (event) {
        var target = event.target
        if (!target || !target.closest) return
        var toggle = target.closest('[data-nav-toggle]')
        if (toggle) {
          var nav = toggle.closest('.site-nav')
          if (!nav) return
          var open = nav.classList.toggle('is-open')
          toggle.setAttribute('aria-expanded', open ? 'true' : 'false')
          return
        }
        var navLink = target.closest('.site-nav__links a')
        if (navLink) {
          document.querySelectorAll('.site-nav.is-open').forEach(function (nav) {
            nav.classList.remove('is-open')
            var button = nav.querySelector('[data-nav-toggle]')
            if (button) button.setAttribute('aria-expanded', 'false')
          })
        }
      })
      document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return
        document.querySelectorAll('.site-nav.is-open').forEach(function (nav) {
          nav.classList.remove('is-open')
          var button = nav.querySelector('[data-nav-toggle]')
          if (button) button.setAttribute('aria-expanded', 'false')
        })
      })
      document.addEventListener('nav', function () {
        document.querySelectorAll('.site-nav.is-open').forEach(function (nav) {
          nav.classList.remove('is-open')
          var button = nav.querySelector('[data-nav-toggle]')
          if (button) button.setAttribute('aria-expanded', 'false')
        })
      })
    }
  `

  return SiteNav
}) satisfies QuartzComponentConstructor<SiteNavOptions>
