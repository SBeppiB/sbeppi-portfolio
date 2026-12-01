import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { componentRegistry } from "./quartz/components/registry"
import type { QuartzComponent } from "./quartz/components/types"
import ConditionalRender from "./quartz/components/ConditionalRender"
import { ArticleTitle } from "@quartz-community/article-title/components"
import {
  SiteNav,
  Hero,
  FeaturedProjects,
  SectionLinks,
  DisciplineSection,
  ProjectGrid,
  SkillGrid,
  ContactPanel,
} from "./quartz/components/portfolio"

const config = await loadQuartzConfig()
export default config

// Registering the portfolio components makes sure their scripts (and any
// component-scoped resources) are collected by the resource emitter, even
// though they are instantiated directly rather than loaded from a plugin.
componentRegistry.register("portfolio/SiteNav", SiteNav, "portfolio")
componentRegistry.register("portfolio/Hero", Hero, "portfolio")
componentRegistry.register("portfolio/FeaturedProjects", FeaturedProjects, "portfolio")
componentRegistry.register("portfolio/SectionLinks", SectionLinks, "portfolio")
componentRegistry.register("portfolio/DisciplineSection", DisciplineSection, "portfolio")
componentRegistry.register("portfolio/ProjectGrid", ProjectGrid, "portfolio")
componentRegistry.register("portfolio/SkillGrid", SkillGrid, "portfolio")
componentRegistry.register("portfolio/ContactPanel", ContactPanel, "portfolio")

// Pages that provide their own heading through a custom component.
const hasCustomHeading = new Set([
  "index",
  "projects/index",
  "writing",
  "game-design",
  "animation-art",
  "skills",
  "contact",
])
const slugOf = (props: { fileData: { slug?: string } }) => props.fileData.slug ?? "index"
const isHome = (slug: string) => slug === "index"
const isProjects = (slug: string) => slug === "projects/index"
const isWriting = (slug: string) => slug === "writing"
const isGameDesign = (slug: string) => slug === "game-design"
const isAnimationArt = (slug: string) => slug === "animation-art"
const isSkills = (slug: string) => slug === "skills"
const isContact = (slug: string) => slug === "contact"

/**
 * `defaults` here fully replaces the equally named slots built from
 * quartz.config.yaml. That is deliberate: the whole header is our custom nav,
 * and `beforeBody` is where per-page portfolio sections are composed.
 */
export const layout = await loadQuartzLayout({
  defaults: {
    header: [SiteNav()],
    beforeBody: [
      ConditionalRender({
        component: ArticleTitle() as unknown as QuartzComponent,
        condition: (props) => !hasCustomHeading.has(slugOf(props)),
      }),
      ConditionalRender({
        component: Hero(),
        condition: (props) => isHome(slugOf(props)),
      }),
      ConditionalRender({
        component: FeaturedProjects(),
        condition: (props) => isHome(slugOf(props)),
      }),
      ConditionalRender({
        component: SectionLinks(),
        condition: (props) => isHome(slugOf(props)),
      }),
      ConditionalRender({
        component: ProjectGrid(),
        condition: (props) => isProjects(slugOf(props)),
      }),
      ConditionalRender({
        component: DisciplineSection(),
        condition: (props) =>
          isWriting(slugOf(props)) || isGameDesign(slugOf(props)) || isAnimationArt(slugOf(props)),
      }),
      ConditionalRender({
        component: SkillGrid(),
        condition: (props) => isSkills(slugOf(props)),
      }),
      ConditionalRender({
        component: ContactPanel(),
        condition: (props) => isContact(slugOf(props)),
      }),
    ],
  },
})
