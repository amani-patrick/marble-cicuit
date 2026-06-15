---
name: Kigali Neon Racing
colors:
  surface: '#15121b'
  surface-dim: '#15121b'
  surface-bright: '#3c3742'
  surface-container-lowest: '#100d16'
  surface-container-low: '#1d1a24'
  surface-container: '#221e28'
  surface-container-high: '#2c2833'
  surface-container-highest: '#37333e'
  on-surface: '#e8dfee'
  on-surface-variant: '#ccc3d8'
  inverse-surface: '#e8dfee'
  inverse-on-surface: '#332f39'
  outline: '#958da1'
  outline-variant: '#4a4455'
  surface-tint: '#d2bbff'
  primary: '#d2bbff'
  on-primary: '#3f008e'
  primary-container: '#7c3aed'
  on-primary-container: '#ede0ff'
  inverse-primary: '#732ee4'
  secondary: '#ffc640'
  on-secondary: '#402d00'
  secondary-container: '#e3aa00'
  on-secondary-container: '#5a4100'
  tertiary: '#4cd7f6'
  on-tertiary: '#003640'
  tertiary-container: '#007184'
  on-tertiary-container: '#b7efff'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#eaddff'
  primary-fixed-dim: '#d2bbff'
  on-primary-fixed: '#25005a'
  on-primary-fixed-variant: '#5a00c6'
  secondary-fixed: '#ffdf9f'
  secondary-fixed-dim: '#f9bd22'
  on-secondary-fixed: '#261a00'
  on-secondary-fixed-variant: '#5c4300'
  tertiary-fixed: '#acedff'
  tertiary-fixed-dim: '#4cd7f6'
  on-tertiary-fixed: '#001f26'
  on-tertiary-fixed-variant: '#004e5c'
  background: '#15121b'
  on-background: '#e8dfee'
  surface-variant: '#37333e'
typography:
  display-lg:
    fontFamily: Sora
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-sm:
    fontFamily: Sora
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Sora
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Sora
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  display-lg-mobile:
    fontFamily: Sora
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 40px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 32px
  xl: 48px
  container-max: 1440px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
---

## Brand & Style
This design system captures the adrenaline of high-stakes marble racing through a style termed "Kigali Neon." It is designed for a competitive, tech-savvy audience that thrives on real-time data and high-energy social interaction.

The visual direction leverages **Glassmorphism** and **High-Contrast Bold** elements to create a sense of depth and urgency. The interface mimics a futuristic heads-up display (HUD), utilizing semi-transparent surfaces, vibrant background blurs, and glowing edge treatments to simulate a high-tech racing command center. The emotional response should be one of excitement, precision, and digital sophistication.

## Colors
The palette is rooted in a "Deep Midnight" foundation to allow neon accents to vibrate against the darkness.
- **Primary (Electric Purple):** Used for primary actions, active states, and "Hero" marble highlights.
- **Secondary (Racing Gold):** Reserved for high-value alerts, podium finishes, and betting "Submit" states.
- **Accent (Cyan):** Used for technical data, secondary UI elements, and telemetry readouts.
- **Surface (Navy Glass):** The base for all containers, utilizing varying levels of opacity (60-80%) to facilitate the glassmorphic effect.
- **Functional Colors:** Green and Red are used strictly for financial outcomes (win/loss) and system warnings.

## Typography
The typographic hierarchy balances expressive geometry with technical precision.
- **Headlines:** Sora provides a futuristic, geometric feel with high x-heights, perfect for racing titles and large odds displays.
- **Body:** Inter ensures maximum legibility during high-speed interactions and social chat flows.
- **Labels:** JetBrains Mono is utilized for all "Live" data, pool totals, and betting slip numbers to evoke a technical, programmatic aesthetic.

## Layout & Spacing
The layout follows a **Fluid Grid** model with a heavy emphasis on information density.
- **Betting Grid:** A 12-column layout on desktop, reflowing to a single column on mobile. Betting slips are anchored to the right rail or a bottom-drawer on mobile.
- **Live Circuit View:** The 3D race space utilizes a "Cinema" aspect ratio, with UI overlays (telemetry/chat) utilizing 15% of the horizontal space on either side.
- **Spacing Rhythm:** Based on a 4px scale to allow for the tight, precise alignment required for data-heavy betting interfaces.

## Elevation & Depth
Depth is established through **Glassmorphism** rather than traditional shadows.
- **Level 1 (Base):** Deep Midnight background (#0d0d1a).
- **Level 2 (Cards/Panels):** Navy Glass (#1a1a2e) at 60% opacity with a 20px Backdrop Blur.
- **Level 3 (Modals/Popovers):** Navy Glass at 85% opacity with a 40px Backdrop Blur and a 1px inner border (Primary Purple at 30% opacity).
- **Glow Effects:** Critical elements (Active Bets, Leading Marble) use an outer "Neon Glow" (0px 0px 12px) using the Primary or Secondary color at 50% opacity.

## Shapes
This design system uses **Soft** geometry. While the brand is high-tech, slight rounding (4px - 8px) helps maintain UI approachability and prevents the interface from feeling "sharp" or aggressive. 
- Small components (Buttons, Chips): 4px (rounded-sm).
- Medium components (Cards, Betting Slips): 8px (rounded-lg).
- Circular elements (Marble Avatars, Camera Toggles): Full pill/circle.

## Components
- **Buttons:** Primary buttons use a solid Electric Purple fill with a subtle "Cyan" outer glow on hover. "Camera Control" buttons are circular, translucent glass icons that highlight only the active view angle.
- **Betting Slips:** High-contrast cards featuring JetBrains Mono for the wager amount. The "Submit Bet" button uses the Racing Gold to signify a high-value action.
- **Real-time Pool Updates:** Small, pill-shaped chips with a "Cyan" border and a pulsing dot animation to indicate live data streaming.
- **Telemetry Chips:** Small labels used to track marble speed and position, styled with monospaced text for a "HUD" feel.
- **Input Fields:** Dark, recessed glass fields with a 1px border that glows "Electric Purple" when focused.