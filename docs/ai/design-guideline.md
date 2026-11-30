# <Product name> — design guideline

> Source: <brand/design source document and where it lives>, converted on <YYYY-MM-DD>. Owner: <role>. **This is the design standard for the web frontend.** When the source changes, update this file in the same change.

**How the AI uses this file:** it wins every conflict with a design skill (`.claude/skills/`), a library default or a personal preference. Existing screens that do not yet follow it are changed only when a story asks for it; new screens follow it from the start. The values marked `<…>` are yours to fill; the rules around them are a sensible default for a formal, data-heavy business application — delete what doesn't fit your product.

## 1. Core design principles

- **User-first:** design around the user's goals, tasks and context.
- **Consistency:** repeatable layouts, components, colours, typography and interaction patterns.
- **Clarity:** navigation, calls to action and page hierarchy are easy to understand.
- **Accessibility:** usable by people with different abilities, devices and input methods.
- **Performance:** speed, stability and responsiveness are part of design quality.
- **Scalability:** patterns that support future content, features and growth.

## 2. Brand identity

- App name: **<App name>**. Tagline: **<tagline>**.
- Logo variants: `<logo-square>` (splash, stacked), `<logo-horizontal>` (login, light backgrounds), `<logo-white>` (dark or gradient backgrounds only).
- Never place the dark-text logo on a dark background.

## 3. Colour palette

| Name | Token | Hex | Usage |
|---|---|---|---|
| Primary | `--color-primary` | `<#hex>` | Main buttons, active states, links |
| Primary dark | `--color-primary-dark` | `<#hex>` | Gradient end, dark headers |
| Accent | `--color-accent` | `<#hex>` | Light accents, tile backgrounds |
| Background | `--color-bg` | `<#hex>` | Page backgrounds |
| Text primary | `--color-text` | `<#hex>` | Primary text |
| Text secondary | `--color-text-muted` | `<#hex>` | Secondary or muted text |
| Border | `--color-border` | `<#hex>` | Card and tile outlines |
| Success | `--color-success` | `<#hex>` | Approved / complete status |
| Danger | `--color-danger` | `<#hex>` | Errors, rejected status, critical actions |
| Warning | `--color-warning-bg` / `--color-warning-border` | `<#hex>` | Warning banners |

**Signature gradient (optional):** `<from>` → `<to>`. Use it sparingly: sidebar, profile header, hero.

### Soft (pastel) tokens

| Token | Hex | Usage |
|---|---|---|
| `soft-success-bg` | `<#hex>` | Approved badges, safe table actions |
| `soft-info-bg` | `<#hex>` | View, details, neutral helper actions |
| `soft-warning-bg` | `<#hex>` | Pending status, reminders |
| `soft-progress-bg` | `<#hex>` | In-progress badges |
| `soft-danger-bg` | `<#hex>` | Soft danger surfaces where the action is not destructive yet |
| `critical-danger-bg` | `<#hex>` | Only high-impact actions: Delete, Deactivate, Disable, Reject |

In code, use theme tokens / CSS variables, never raw hex in components (compliance rule, if your stack pack has one).

## 4. Typography

Font: **<typeface>**, app-wide.

| Style | Size | Weight | Use |
|---|---|---|---|
| Heading 1 | <28px> | Bold | Page headings |
| Heading 2 | <22px> | SemiBold | Section and screen titles |
| Body | <14px> | Regular | Default text |
| Caption | <12px> | Regular | Secondary, helper or small text |

## 5. Layout and spacing

- Clean, card-based layouts; light, spacious, easy-to-scan pages.
- Consistent spacing between headers, sections, cards, forms, buttons and tables (<spacing scale>).
- The primary colour for main actions and active states only.

## 6. Navigation

- Labels that match the product's modules and user tasks.
- Active navigation state is visible (primary colour or gradient).
- Works with keyboard, touch, mouse and assistive technologies.

## 7. Accessibility

- Contrast at least 4.5:1 for text, 3:1 for large text and UI boundaries.
- Never rely on colour alone to communicate meaning.
- Visible focus states; logical heading order; meaningful alt text for informative images.
- Hit areas at least 40×40px on desktop, 44×44px on touch layouts.

## 8. UI components

| Component | Guideline |
|---|---|
| Primary button | Primary/soft background with readable text. No neon or over-saturated colours. |
| Secondary button | Outlined, or a very light soft background, same shape. |
| Table action and icon buttons | Soft tokens only; consistent with the action's meaning. |
| Danger / critical buttons | Only critical actions use the strong danger colour. Sparingly. |
| Text field | Rounded rectangle, light outline, visible focus state. |
| Card / tile | Background colour, light border, small radius. |
| Status badge | Soft status colours; strong colour only for rejected/critical. |
| Modal | Sections in this order: Summary, Details, Attachments, Actions, **Audit at the bottom**. |
| Icons | **<one icon library> only.** No mixing libraries without a formal exception. |

### Border radius

| Element | Radius |
|---|---|
| Buttons | <6–8px> (no pill buttons except small/compact filters) |
| Inputs and dropdowns | <6px> |
| Cards and tiles | <8–10px> |
| Tables | <6px>, outer container only |
| Modals and drawers | <10–12px> |
| Badges | <4–6px> |

## 9. Tables and pagination

- **Default <10> rows per page**; options <10, 25, 50>.
- Pagination controls at the <bottom-right>; optional "Showing 1–10 of 124" at the <bottom-left>.
- Comfortable row height, clear column labels, consistent column order.
- Empty states say what happened and the next action; loading and error states always present.
- Server-side paging, search, filter and sort for any list that can grow.

### Responsive tables and modals

- **Desktop:** full columns when space allows.
- **Tablet:** keep the key columns; horizontal scroll for secondary ones.
- **Mobile:** stacked cards when the table is hard to scan; keep identifiers, status and key actions.
- Modals: centred on desktop, wider sheet on tablet, full-screen or bottom sheet on mobile. Long content scrolls the body while title and primary actions stay visible.

## 10. Content and tone

- Plain, direct language. Lead with the most important information or action.
- Short paragraphs and lists; consistent terminology; no unnecessary jargon.

## 11. Formal application standards

- **Professional tone:** no playful decorations, bouncy animations, exaggerated shadows or neon colours.
- **Data-first layout:** records, statuses, requests, audit trails and role-specific actions come before decoration.
- **Role-based visibility:** show actions by role and permission. (The server must still enforce permissions; `CLAUDE.md` §5.)
- **Auditability:** status changes, approvals and administrative actions show timestamps, responsible users and audit logs where applicable.
- **Form discipline:** labels, required indicators, helper text, field-level validation messages, logical sections.
- **Confirmation** before Delete, Deactivate, Disable, Reject, Reset, bulk changes and irreversible changes.
- **Sensitive data:** mask or limit visibility of financial details, identification numbers and credentials by permission.
- **Performance:** large record sets page and filter on the server; no animations that slow work.
