# NutriTrack Design System

**Memorable thing:** "I trust this with my goals, I am in control"

This design system anchors every interface decision. Users should feel transparent clarity over their fitness/nutrition choices, with guardrails that inform (never restrict) their freedom.

---

## Brand & Voice

**Tone:** Data-dense but human. Technical precision without corporate distance. Empowering, not authoritative.

**Emotional anchor:**
- Users come with specific goals (macro targets, allergies, timelines).
- They need *confidence* that the app respects those constraints.
- They need *visibility* into why a meal is or isn't recommended.
- They want *control*—not to be told "no," but to understand the trade-offs.

---

## Color System

| Role | Color | Hex | Usage |
|------|-------|-----|-------|
| Primary | Blue | `#1E40AF` | CTA buttons, headers, key interactions |
| Secondary | Blue (light) | `#3B82F6` | Secondary buttons, links, accents |
| Status: Good | Green | `#16A34A` | ✓ Guardrail passed, safe state |
| Status: Warning | Amber | `#D97706` | ⚠️ Guardrail flagged, needs attention |
| Status: Blocked | Red | `#DC2626` | ✗ Hard-block (allergy, timeline breach) |
| Text: Primary | Slate 900 | `#0F172A` | Body text, headings |
| Text: Secondary | Slate 600 | `#475569` | Labels, hints |
| Text: Tertiary | Slate 500 | `#64748B` | Disabled states, metadata |
| Background: Base | White | `#FFFFFF` | Main canvas |
| Background: Elevated | Slate 50 | `#F8FAFC` | Cards, sections |
| Background: Subtle | Slate 100 | `#F1F5F9` | Hover, selection |
| Border | Slate 200 | `#E2E8F0` | Lines, dividers |

### CSS Variables

```css
:root {
  --color-primary: #1E40AF;
  --color-primary-light: #3B82F6;
  --color-success: #16A34A;
  --color-warning: #D97706;
  --color-error: #DC2626;
  
  --color-text-primary: #0F172A;
  --color-text-secondary: #475569;
  --color-text-tertiary: #64748B;
  
  --color-bg-base: #FFFFFF;
  --color-bg-elevated: #F8FAFC;
  --color-bg-subtle: #F1F5F9;
  --color-border: #E2E8F0;
}
```

---

## Typography

| Role | Font | Size | Weight | Line Height |
|------|------|------|--------|-------------|
| H1 | Fira Code | 32px | 700 | 1.2 |
| H2 | Fira Code | 24px | 600 | 1.3 |
| H3 | Fira Code | 18px | 600 | 1.4 |
| Body | Fira Sans | 16px | 400 | 1.6 |
| Small | Fira Sans | 14px | 400 | 1.5 |
| Micro | Fira Sans | 12px | 500 | 1.4 |
| Input | Fira Sans | 16px | 400 | 1.5 |

**Tone:** Monospace headings (technical, precise), sans-serif body (readable, approachable).

---

## Spacing Scale

```
4px:   0.25rem (micro gaps)
8px:   0.5rem  (tight spacing)
12px:  0.75rem (default gap)
16px:  1rem    (standard padding)
24px:  1.5rem  (section margin)
32px:  2rem    (major section margin)
48px:  3rem    (page-level margin)
```

Apply consistently: card padding 16px, section margin 24px, page gutter 32px.

---

## Components

### KPI Card

| Metric | Current | Target | Progress |
|--------|---------|--------|----------|
| Protein | 85g | 120g | [===========----] 71% |
| Carbs | 220g | 200g | [=============--] 110% ⚠️ |
| Fat | 50g | 65g | [========------] 77% |

**Structure:**
- Header: metric name (Fira Code, 14px, secondary text)
- Value: current / target (Fira Code, 28px, primary text)
- Bar: progress bar (4px tall, primary-light fill)
- Flag: amber ! if overage (amber text, Fira Sans 12px)
- Spacing: 16px padding, 8px gaps between elements

**States:**
- Normal: green bar (✓)
- Over target: amber bar + warning icon (⚠️)
- Blocked (red): only for hard stops (shown separately)

### Guardrail Row (Meal Suggestion Screen)

Four inline checks: **Allergy | Macro | Budget | Timeline**

```
✓ Allergy  ✓ Macro  ⚠️ Budget  ✓ Timeline
```

**Each check:**
- Icon (✓ green, ⚠️ amber, ✗ red): 16px, centered
- Label: "Allergy" (Fira Sans 12px, secondary text)
- Status text (on hover/expanded): "Peanut-free ✓" or "Over budget by $2" (Fira Sans 12px, status color)

**Layout:** horizontal flex, 12px gap, full width of card. On mobile (<375px): stack vertically if space is tight.

**Interaction:**
- Default: icon + label only (compact)
- Hover/tap: expand to show status detail
- Flagged (amber/red): pre-expanded, show reason inline

### Meal Log Item

```
┌─────────────────────────────────────┐
│ Chicken & Rice              12:45pm │
│ 420 kcal | P:42g C:48g F:12g        │
│ ✓ Allergy ✓ Macro ✓ Budget ✓ Time  │
└─────────────────────────────────────┘
```

**Structure:**
- Title + time (Fira Sans 14px, dark text)
- Nutrition summary (Fira Sans 12px, secondary text)
- Guardrail row (see above)
- Row highlight on hover (bg-subtle, no border radius change)
- Padding: 12px, gap 8px between stacked elements

**States:**
- Normal: slate 50 bg
- Hover: slate 100 bg
- Flagged (macro overage): subtle amber tint bg

### Form Input

```
Daily Budget
$25.00
┌─────────────────────────────────────┐
│ 25.00                               │
└─────────────────────────────────────┘
```

**Structure:**
- Label (Fira Sans 12px, secondary text)
- Hint (Fira Sans 12px, tertiary text, optional)
- Input field (Fira Sans 16px, 44px min height for touch)
- Border: 1px slate 200, rounded 4px
- Focus: border slate 400, shadow subtle primary

**States:**
- Default: border slate 200
- Focus: border primary, shadow 0 0 0 3px primary @ 10%
- Filled: text primary
- Disabled: bg-subtle, text tertiary, cursor not-allowed

### Button (Primary)

```
Log Meal
```

**Structure:**
- Label (Fira Sans 16px, white text, weight 600)
- Background: primary blue
- Padding: 12px 24px (min height 44px for touch)
- Border radius: 4px
- Spacing below: 16px to next element

**States:**
- Default: primary blue
- Hover: primary-dark (darker blue)
- Active: primary-darker
- Disabled: slate 300, cursor not-allowed

### Button (Secondary)

```
Get Another
```

**Same as primary, but:**
- Background: transparent
- Border: 1px primary blue
- Text: primary blue
- Hover: bg-subtle (slate 50)

### Tag (Allergy)

```
Peanut-Free
```

**Structure:**
- Label (Fira Sans 12px, primary text)
- Background: primary-light @ 15% (very light blue tint)
- Padding: 4px 8px
- Border radius: 3px
- Remove icon: × (on hover/focus)

---

## Layout & Patterns

### Data-Dense Grid

KPI cards arranged in a 3-column grid on desktop, 2-column on tablet, 1-column on mobile. Cards are equal height. Spacing: 16px gap.

```
Desktop (1024px+):
[Card] [Card] [Card]
[Card] [Card] [Card]

Tablet (768px-1023px):
[Card] [Card]
[Card] [Card]

Mobile (< 768px):
[Card]
[Card]
[Card]
```

### Meal Suggestion Overlay

Full-width card overlaying the bottom of the screen or centered modal. Contains:
1. Meal preview (image 200px × 150px, rounded 8px)
2. Title + estimated nutrition badge
3. Guardrail row (4 checks)
4. Guardrail note (if amber/red flag present)
5. Two buttons: "Add to Plan" (primary) + "Get Another" (secondary)

Padding: 24px. Gap: 12px between stacked elements.

### Responsive Breakpoints

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Mobile | ≤ 374px | 1-column, full-width, stacked buttons |
| Mobile+ | 375–767px | 1–2 column, stacked buttons |
| Tablet | 768–1023px | 2–3 column, side-by-side buttons |
| Desktop | ≥ 1024px | 3+ column, full flexibility |

**Touch targets:** Minimum 44px × 44px (all buttons, inputs, tappable elements).

---

## Guardrail Visual Language

Guardrails are the heart of NutriTrack. The visual language reflects the memorable thing: transparency + control.

### Five Checks

1. **Allergy/Restriction**
   - ✓ Green: No allergens detected
   - ✗ Red: HARD BLOCK—allergen found, meal unavailable
   - No amber state (binary safety check)

2. **Macro Overage**
   - ✓ Green: Within 10% of target
   - ⚠️ Amber: 10–25% over target (warning, user can still add)
   - ✗ Red: >25% over (severe overage, might show warning but allow override with confirmation)

3. **Budget**
   - ✓ Green: Within budget
   - ⚠️ Amber: Over budget, show overage amount
   - (No red hard-block; user controls spending)

4. **Timeline (Fitness Goal)**
   - ✓ Green: Meal fits within timeline
   - ✗ Red: HARD BLOCK—meal prep time + current time > goal deadline
   - (Prevents late meals from delaying goal deadlines)

5. **Nutrition Score**
   - Logged in recommendation_log as JSONB
   - Not visually surfaced per-check, but informs algorithm (quality scoring for future ML training)

### Visual Rules

- **Green ✓**: Brand success color, full opacity. Conveys "safe, clear to proceed."
- **Amber ⚠️**: Brand warning color, full opacity. Conveys "attention needed, but you decide."
- **Red ✗**: Brand error color, full opacity. Conveys "blocked, cannot proceed without override" (allergy + timeline only).

**Icon style:** simple, 16px, inline with label. No shadows or effects—clarity over polish.

**Interaction:**
- Hover/tap to expand: show reason (e.g., "Peanut detected in recipe" or "5 min over your 8:00 PM deadline").
- Amber states are *warnings*, not denials. Users can still add meals and learn their impact.
- Red states block until resolved (user confirms allergy is safe, or postpones goal deadline).

---

## Accessibility

### Color Contrast

- Text on primary blue: white (100% white on 7% opacity → 8.5:1 contrast ✓)
- Text on slate 50: slate 900 (≈17:1 contrast ✓)
- Green ✓ + red ✗ are not the only differentiators—always pair with text labels and icons

### Touch Targets

- Minimum 44px × 44px for all interactive elements
- Spacing between targets: ≥8px to prevent accidental mis-taps

### Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
```

Hover effects degrade gracefully; no animations required for core UX.

### Keyboard Navigation

- Tab order: left-to-right, top-to-bottom
- Focus indicator: 2px primary-blue outline, 4px offset
- All buttons and inputs must be keyboard-accessible

---

## Implementation Guidelines

### For Frontend

- Use CSS variables from the color system (`:root` block above).
- Spacing: use a consistent 4px scale (multiples of 4).
- Typography: apply Fira Code for headings, Fira Sans for body—check font loading (no rendering delay).
- Guardrails: store check results in component state/prop; render dynamically based on `{ status: 'pass' | 'warn' | 'block' }`.
- Responsive: use CSS media queries at breakpoints (375px, 768px, 1024px). Mobile-first development.

### For Backend

- Guardrail engine (mealPlannerGuardrails.ts) computes checks and returns structured results:
  ```ts
  {
    allergy: { status: 'pass' | 'block', reason?: string },
    macro: { status: 'pass' | 'warn', overage?: number },
    budget: { status: 'pass' | 'warn', overage?: number },
    timeline: { status: 'pass' | 'block', minutesOver?: number },
    nutrition: { score: number } // JSONB logged for ML
  }
  ```
- Store results in recommendation_log for audit trail and future training.

---

## Screens

### Screen 1: Dashboard

**Purpose:** Show user's daily progress at a glance.

**Content:**
- Three KPI cards (Protein, Carbs, Fat) with progress bars
- Budget card showing daily spend / limit
- Recent meals list (last 5) with guardrail row for each
- Floating "Log Meal" CTA button (primary blue, bottom-right)

**Layout:** Grid (3 columns on desktop, 2 on tablet, 1 on mobile).

**Interaction:** Tap a meal to see full details; tap "Log Meal" to open suggestion flow.

### Screen 2: Meal Suggestion

**Purpose:** Present a meal recommendation with guardrail transparency.

**Content:**
1. Meal preview image (rounded 8px, 200px tall)
2. Title + estimated nutrition badge
3. Guardrail row (4 checks, color-coded)
4. Guardrail note (expanded on amber/red, e.g., "Macro overage: 15g carbs over target")
5. "Add to Plan" button (primary)
6. "Get Another" button (secondary)

**Layout:** Centered card, 80% width on desktop, 90% on mobile. Overlay or modal.

**Interaction:** Tap "Add" to log the meal; tap "Get Another" to fetch a new suggestion. Tap any amber/red check to see full details.

### Screen 3: Profile Setup

**Purpose:** Gather user goals and constraints.

**Sections:**
1. **Allergies** (tag input): Add/remove allergens, select severity (mild/moderate/severe)
2. **Daily Macro Targets** (number inputs): Protein (g), Carbs (g), Fat (g)
3. **Daily Budget** (currency input): Max spend per day
4. **Fitness Timeline** (radio + inputs): Cut/Maintain/Bulk, target weight, goal date

**Layout:** 4 sections stacked vertically, each with label + inputs. Progress bar: "Step 1 of 4".

**Buttons:** Back, Next (primary).

**Interaction:** Validate inputs on blur; highlight errors in red. Progress bar updates on Next; Back returns without clearing (draft saved locally).

---

## Guardrails: Detailed Logic

Stored in guardrail checks in recommendation_log:

| Check | Hard Block | Warning | Green | Source |
|-------|-----------|---------|-------|--------|
| Allergy | Allergen match (severity ≥ moderate) | None (binary) | No match | user_allergies |
| Macro | None | >10% over target | Within 10% | user macro targets + food_items |
| Budget | None | Over daily limit | Under limit | cost_cents + daily budget |
| Timeline | Current time + prep_time > goal deadline | None (binary) | Fits in time | prep_time_minutes + user fitness deadline |
| Nutrition | None | None (logged only) | Score stored | guardrail_checks.nutrition JSONB |

---

## Memorable Thing in Practice

Every design decision reflects: **"I trust this with my goals, I am in control."**

- **Transparency:** Guardrails are visible, not hidden. Users see why a meal is or isn't recommended.
- **Agency:** Amber warnings don't block. Users choose to exceed their targets, and the app logs it for reflection.
- **Clarity:** Data-dense layout means nothing is buried. Every metric is one glance away.
- **Confidence:** Guardrails work. Users trust that the app won't recommend a peanut-laden meal to someone with a peanut allergy.

The design system reinforces this at every level: color, spacing, interaction, and information hierarchy.

---

## Future Extensions

- Dark mode: maintain contrast, invert bg-base/elevated/subtle
- Animated progress bars (if reduced-motion not set)
- Search/filter for meals (tag-based)
- Meal history with replay option (one-tap re-log a meal from history)
- Barcode scanning integration (Open Food Facts)
