---
name: LociGraph
description: See what you think, and the evidence around it.
colors:
  accent: "#22378f"
  accent-ink: "#ffffff"
  shell: "#22378f"
  shell-hover: "#3249a8"
  shell-ink: "#dee5fb"
  waiting: "#ffd23f"
  reality: "#0f6b52"
  perception: "#8a4b00"
  interpretation: "#7a2f6f"
  open: "#ffdcd6"
  open-ink: "#a01d10"
  canvas: "#e9edfb"
  surface: "#ffffff"
  surface-hover: "#f1f4fd"
  ink: "#141a33"
  muted: "#4c5678"
  hairline: "#cbd4f0"
  control: "#7483b8"
  accent-dark: "#abbaff"
  accent-ink-dark: "#10152b"
  shell-dark: "#1d2d75"
  shell-hover-dark: "#2b3e91"
  shell-ink-dark: "#dee5fb"
  waiting-dark: "#ffd23f"
  reality-dark: "#6fd3b1"
  perception-dark: "#f2b66d"
  interpretation-dark: "#e2a3d7"
  open-dark: "#4d2024"
  open-ink-dark: "#ffb8ac"
  canvas-dark: "#10152b"
  surface-dark: "#182040"
  surface-hover-dark: "#212b52"
  ink-dark: "#e8ecfb"
  muted-dark: "#abb6dd"
  hairline-dark: "#313d6e"
  control-dark: "#6d7db8"
typography:
  display:
    fontFamily: "Commissioner, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 1
  headline:
    fontFamily: "Commissioner, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Commissioner, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  item-title:
    fontFamily: "Commissioner, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.556
  body:
    fontFamily: "Commissioner, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Commissioner, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.429
  voice:
    fontFamily: "STIX Two Text, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.375
  voice-pair:
    fontFamily: "STIX Two Text, serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.375
  voice-large:
    fontFamily: "STIX Two Text, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  control: "6px"
spacing:
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-hover}"
  button-delete-confirm:
    backgroundColor: "{colors.open-ink}"
    textColor: "{colors.open}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-decide:
    textColor: "{colors.open-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-decide-hover:
    backgroundColor: "{colors.open-ink}"
    textColor: "{colors.open}"
  button-enter:
    backgroundColor: "{colors.waiting}"
    textColor: "{colors.ink}"
    typography: "{typography.item-title}"
    rounded: "{rounded.control}"
    padding: "0 24px"
    height: "48px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "44px"
  filter-tab:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  filter-tab-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
  nav-item:
    textColor: "{colors.shell-ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  nav-item-hover:
    backgroundColor: "{colors.shell-hover}"
    textColor: "#ffffff"
  nav-item-current:
    backgroundColor: "#ffffff"
    textColor: "#22378f"
  list-surface:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "0 24px"
  notice-error:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.open-ink}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  contradiction-open:
    backgroundColor: "{colors.open}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "24px"
  contradiction-decided:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "24px"
---

# Design System: LociGraph

## Overview

**Creative North Star: "The Glossed Page"**

LociGraph is set like a manuscript page with commentary around its text. A concept sits in the centre and its evidence is set around it: what is recorded as fact on the left, what is perception or interpretation on the right, and what is still undecided in a band below. The page is for reading. The map is one part of it, not a dark stage with a detail drawer.

The world is lapis: a deep blue menu, a pale lapis ground and plain reading surfaces. Colour is spent on meaning. Three hues say how a claim is held, and one flat coral field says that something is waiting for the owner. Two typefaces split the voices: the interface speaks in a sans, and the owner's own words are set in a serif.

Choosing a concept re-sets the commentary. Each side slides 28px outward from the centre as it is revealed, over 420ms with a fast start and a long settle. That is the one signature movement; other motion only shows state, and reduced-motion settings collapse all of it.

**Key Characteristics:**
- Evidence set around a concept, with reality, perception and interpretation apart
- Lapis menu, pale lapis ground, flat reading surfaces
- Whole fields of coral for what is undecided
- A serif for the owner's words, a sans for everything else
- Flat, with one small corner radius and 44px targets
- Light and dark modes with the same roles

## Colors

A lapis world with three evidence hues and one coral field. Every token has a light and a dark value; the `-dark` entries in the frontmatter are the dark values of the same names, not extra colours. Light is the default; the owner switches from the menu and the choice is remembered.

### Primary
- **Lapis** (`accent`): primary buttons, links, the selected filter, text selection, the caret and the focus ring. In dark mode it becomes a pale lapis with dark text on it.
- **Lapis Shell** (`shell`, `shell-hover`, `shell-ink`): the side menu, the sign-in panel and the landing page's blue sections. It stays deep blue in both modes. The current menu item is a white tab with lapis text in both modes.

### Secondary
- **Reality Green** (`reality`): the reality heading and facet name.
- **Perception Ochre** (`perception`): the perception heading and facet name.
- **Interpretation Plum** (`interpretation`): the interpretation heading and facet name.

### Tertiary
- **Open Coral** (`open`): a flat field behind undecided contradictions and waiting items.
- **Open Ink** (`open-ink`): headings and actions on coral; error borders and text; failed job status; the final delete confirmation.
- **Waiting Yellow** (`waiting`): waiting counts and the focus ring on the lapis shell, and the landing page's entry button. It does not appear on reading surfaces.

### Neutral
- **Pale Lapis** (`canvas`): the page ground, the area behind the map, and the owner's messages in the Custodian.
- **Reading Surface** (`surface`, `surface-hover`): lists, evidence columns, the top bar, fields and secondary buttons. White in light mode.
- **Lapis Ink** (`ink`): main text.
- **Muted Lapis** (`muted`): dates, sources, counts, hints and placeholders.
- **Hairline** (`hairline`): dividers between rows, loading blocks and progress tracks.
- **Control Line** (`control`): borders of fields and secondary buttons. It clears 3:1 against both the ground and the surface in both modes.

The map draws on a canvas that cannot read these tokens, so it keeps its own three steps of lapis per mode: quiet, active and selected. The sidecar lists them.

### Named Rules
**The Open Field Rule.** The coral field means undecided or waiting, and nothing else. When an item is decided, its field returns to the plain surface in place.

**The Bordered Error Rule.** Errors and failed jobs use the reading surface with a full open-ink border and open-ink text or heading. They never use the coral field.

**The Held Apart Rule.** Reality, perception and interpretation are always shown apart, and a concept's evidence is counted apart. Each has its own colour and its name in words, so colour is never the only signal.

## Typography

**Display Font:** Commissioner (with sans-serif)
**Body Font:** Commissioner (with sans-serif)
**Voice Font:** STIX Two Text (with serif)

**Character:** Commissioner is a plain, open sans for headings, controls and explanations. STIX Two Text is a bookish serif that marks a passage as something the owner said. Figures are tabular everywhere, so counts line up.

### Hierarchy
- **Display** (700, 3.75rem, 1): the product name on the landing page. It is 3rem below 640px.
- **Headline** (600, 1.875rem, 1.2): one page title per screen, with its count beside it in muted body text.
- **Title** (600, 1.25rem, 1.4): section headings and review candidates. "Left open" on the map page and the landing page's facet headings step up to 1.5rem.
- **Item title** (600, 1.125rem, 1.556): concept and source names in lists, and the facet headings over evidence.
- **Body** (400, 1rem, 1.5): interface text, kept to 65–75ch. Buttons use the same size at 600.
- **Label** (400, 0.875rem, 1.429): dates, sources, confidence and status, in sentence case.
- **Voice** (400, 1.125rem, 1.375): claims, to 65ch. Longer passages from a source open up to a 1.625 line height.
- **Voice pair** (400, 1.25rem, 1.375): two contradicting claims side by side.
- **Voice large** (400, 1.5rem, 1.375): the single claim on its own page, to 40ch.

### Named Rules
**The Owner's Voice Rule.** STIX Two Text is for the owner's own words only: claims and the passages they came from. Titles, labels, concept names, descriptions, system messages and Custodian replies use Commissioner.

## Layout

**Shell.** From 1024px the app is a 216px sticky menu beside the content. Below that the menu becomes a dialog up to 300px wide (85% of the viewport at most). A 64px sticky top bar holds the search field and "Ask the Custodian", which shortens to "Ask" below 640px.

**Pages.** Content is centred at up to 1200px, with 16px side padding, or 32px from 640px, and 32px above and below. A page is a title row, its filters, then one list on a reading surface. Rows are divided by hairlines with 20px of vertical room; sections sit 40px apart.

**The map page.** It runs edge to edge. From 1280px it fills the height under the top bar in three columns: 300px of reality, the map, and 300px of perception with interpretation beneath it. Below them a full-width band shows what is left open. The band is always 168px high and scrolls inside, so the map never resizes between concepts. It is coral only when something is open. Below 1280px the map comes first at 44% of the viewport height (280px at least), and tabs with counts show one side of the evidence at a time.

**Changing concept.** The last concept's evidence stays in place until the next has loaded, then the page changes once. While it waits, the old evidence dims to half strength after 200ms and is marked busy for assistive technology.

**Breakpoints.** 640, 768, 1024 and 1280px. Spacing follows a 4px scale; the steps in the frontmatter are the ones in regular use.

### Named Rules
**The Still Map Rule.** Loading evidence, or a change in how much is open, never moves or resizes the map on a wide screen.

**The Two Ways In Rule.** Every concept is reachable without the 3D map: the concept picker above it lists them all and works by keyboard, and choosing in either marks both. If the browser cannot draw the map, the page says so and the picker still works.

## Elevation & Depth

The system is flat. Depth comes from tone: pale lapis ground, then reading surface, then the lapis shell. Rows and lists have no shadows, and hover changes the fill instead of lifting.

### Shadow Vocabulary
- **Panel edge** (`box-shadow: -8px 0 24px rgb(20 26 51 / 0.16)`): the Custodian panel only, from 640px, where it lies over a page that stays usable. On a phone the panel is full screen and has no shadow.

The mobile menu dims the page behind it with half-strength ink.

### Named Rules
**The Flat Page Rule.** A shadow is allowed only where a panel covers a page that can still be used.

## Shapes

One gentle corner (6px) serves buttons, fields, tabs, menu items, lists and notices. Areas that meet the frame or each other, such as the evidence columns, the open band, the top bar and the menu, are square. The only fully round forms are the progress bar and the planets, which are flat discs.

Borders are 1px. They mark controls and errors; hairlines divide rows. The file drop area is the one dashed border (2px). Icons are 20px line drawings with a 1.75 stroke and round ends, and always sit beside a label or carry an accessible name.

## Components

### Buttons
Plain, solid and easy to hit.
- **Shape:** gently rounded (6px), at least 44px high, 16px side padding, semibold text on one line.
- **Primary:** lapis with its paired ink. It brightens by 10% on hover.
- **Ghost:** reading surface with a control-line border. It takes the hover surface on hover.
- **Decide:** open-ink text and border on the coral field. Hover fills it with open ink.
- **Delete confirmation:** open-ink fill, shown only after a first Delete press, beside "Keep it", which has the focus.
- **Focus:** a 2px lapis outline, 2px away from the control; yellow on the lapis shell.
- **Disabled / busy:** 55% opacity. While work runs the label says so, as in "Saving…".

### Filter tabs
For a handful of choices. Unselected tabs are muted text with no box; the selected one is solid lapis and semibold. Longer lists use a labelled select.

### Lists and surfaces
A list is one reading surface with 6px corners and hairline dividers, not a stack of cards. Side padding is 16px, or 24px from 640px. Empty states use the same surface with muted text and say what to do next.

### Inputs / Fields
- **Style:** reading surface, 1px control-line border, 6px corners, 44px high, 1rem text. Selects draw their own chevron.
- **Focus:** the shared 2px outline.
- **Error:** open-ink semibold text directly below the field, tied to it for screen readers.
- **Disabled:** 60% opacity.

### Navigation
Three unlabelled groups on the lapis shell: explore, decide, archive. Items are pale lapis text; hover lifts the fill one step. The current item is a white tab with semibold lapis text. A bold yellow count at the right marks what is waiting, and screen readers hear what the number means. An unknown count is left out, never shown as zero.

### Claim
The claim itself is the link, in the voice serif, underlined on hover. Beneath it a muted label line gives the facet in its colour, the type, the confidence, the source and the date. Inside an evidence column the facet, type and confidence are left out, because the heading already names the facet.

### Evidence
A facet heading in its own colour with its count, as in "Reality · 3 claims", above its claims 20px apart. Reality and perception stay visible when empty and say so in a sentence. Interpretation appears only when it has claims.

### Contradiction
Two claims side by side from 768px, stacked below. Coral with four decision buttons while undecided. Once decided it stays where it was, turns to the plain surface and shows the decision.

### Error notice
Reading surface, full open-ink border, open-ink text, up to 75ch, announced as an alert. An error names the problem and the recovery, as in "Your decision was not saved. Try again." Errors tied to one row or field are open-ink semibold text beside it, without a box.

### Concept map
Flat lapis discs on the pale ground: size shows weight, stronger colour shows activity, and the chosen one takes the strongest step. Labels are page text placed under their discs and hidden where there is no room; the chosen label is larger, bold and always shown. New concepts say "(new)" until opened. The map turns by dragging. On touch, vertical swipes over it scroll the page and only sideways ones turn it. A note under the map explains how to read it, and the page says when a concept's place is provisional.

### Custodian panel
A 420px panel at the right from 640px, with the page beside it still usable; full screen and modal on a phone. The owner's messages sit on pale lapis, replies on the plain surface. A proposal is a pale lapis block with Accept and Reject; once answered it shrinks to one muted line.

### Loading
Pulsing hairline-coloured blocks in the shape of what is coming, with "Loading" for screen readers.

## Do's and Don'ts

### Do:
- **Do** keep the coral field for undecided or waiting items, and return it to the plain surface once decided.
- **Do** show errors and failed jobs on the reading surface with a full open-ink border and text.
- **Do** name the problem and the recovery in every error message.
- **Do** set reality, perception and interpretation apart, each with its name and, in a concept's evidence, its count.
- **Do** keep every concept reachable by keyboard without the 3D map.
- **Do** let vertical swipes over the map scroll the page on touch screens.
- **Do** keep the last concept's evidence on screen until the next has loaded.
- **Do** define both a light and a dark value for any new colour role, and give both modes the same meaning.
- **Do** keep controls at least 44px high.

### Don't:
- **Don't** set interface text, system messages or Custodian replies in STIX Two Text.
- **Don't** use the coral field for errors, failures or decoration.
- **Don't** rely on colour alone to say how a claim is held.
- **Don't** let the map resize between concepts on a wide screen.
- **Don't** draw links between concepts on the map; nearness means similar meaning and nothing more.
- **Don't** add shadows to lists, rows or fields.
- **Don't** show an unknown count as zero.
