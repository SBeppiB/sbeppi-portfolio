import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

interface ContactLink {
  label: string
  url: string
}

interface ContactData {
  kicker?: string
  heading?: string
  blurb?: string
  email?: string
  links?: ContactLink[]
}

/** Contact call-to-action driven by `contact:` frontmatter in `content/contact.md`. */
export default (() => {
  const ContactPanel: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
    const raw = (fileData?.frontmatter?.contact ?? {}) as ContactData
    const email = raw.email ? String(raw.email).trim() : ""
    const links = Array.isArray(raw.links) ? raw.links : []

    return (
      <section class="contact-panel" aria-labelledby="contact-heading">
        <div class="contact-panel__glow" aria-hidden="true" />
        <div class="contact-panel__content">
          <p class="section-kicker">{raw.kicker ?? "Contact"}</p>
          <h2 id="contact-heading" class="section-title">
            {raw.heading ?? "Get in touch"}
          </h2>
          <p class="section-lede">
            {raw.blurb ??
              "For collaborations, project enquiries or questions about the work on this site, use the email address below."}
          </p>
          {email && (
            <>
              <a class="text-link text-link--large" href={`mailto:${email}`}>
                Email me
                <span class="text-link__arrow" aria-hidden="true">
                  →
                </span>
              </a>
              <p class="contact-panel__email">{email}</p>
            </>
          )}
          {links.length > 0 && (
            <div class="contact-panel__links">
              {links.map((link) => (
                <a href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    )
  }

  return ContactPanel
}) satisfies QuartzComponentConstructor
