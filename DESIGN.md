# Design Brief: Israeli Radio Streaming App

## Purpose & Tone
Premium dark-mode audio streaming interface inspired by pro mixing consoles and modern broadcast design. Refined minimalism with high-contrast controls. Signals: confident, live, professional.

## Color Palette (OKLCH)
| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| Background | 0.99 0 0 | 0.11 0.01 240 | Deep charcoal, eye-friendly |
| Foreground | 0.15 0 0 | 0.97 0 0 | Near-white text |
| Card | 1.0 0 0 | 0.16 0.02 250 | Lifted surface for station cards |
| Primary (Gold) | 0.35 0 0 | 0.72 0.18 65 | Warm accent, play/active states |
| Secondary (Cyan) | 0.95 0 0 | 0.75 0.15 260 | Cool highlight, skip buttons |
| Muted | 0.95 0 0 | 0.35 0.01 240 | Inactive controls, secondary labels |
| Destructive | 0.55 0.22 25 | 0.65 0.19 22 | Stop/error states |

## Typography
- **Display:** Space Grotesk 400/700 — geometric, modern. Station names, frequency display.
- **Body:** DM Sans 400/500/700 — clean, Hebrew-optimized. Labels, descriptions, controls.
- **Mono:** System monospace — timecode/frequency if needed.

## Elevation & Depth
| Level | Light | Dark | Use |
|-------|-------|------|-----|
| Elevated | shadow-elevated | 0 8px 24px rgba(0,0,0,0.4) | Modals, popovers |
| Card | shadow-card | 0 4px 12px rgba(0,0,0,0.3) | Station cards, panels |
| Subtle | shadow-xs | 0 1px 2px rgba(0,0,0,0.05) | Borders, dividers |
| Glow | — | 0 0 20px oklch(primary/0.3) | Active play state |

## Structural Zones
| Zone | Treatment | Border |
|------|-----------|--------|
| Top Bar | Card bg with 12px radius, contains now-playing station name + frequency | border-b border-border |
| Main Content | Deep background, responsive grid (2 cols mobile, 3-4 desktop) of station cards | none |
| Now-Playing Panel | Elevated card with large play/pause button, volume slider, warm gold accent | border-b |
| Player Controls | Bottom bar with prev/next, stop, volume. Compact density. | border-t |

## Spacing & Rhythm
- **Grid:** 1rem base, 2rem gutters between cards on desktop, 1rem mobile
- **Density:** Compact controls (44px min touch target), spacious now-playing (80px play button)
- **Breathing:** Stations grid vs. focused player create visual hierarchy

## Component Patterns
- **Station Card:** Logo placeholder (100x100), station name (16/700), frequency (12/500 muted), play button (primary gold on hover)
- **Play Button:** 80px circle, primary gold, subtle glow on active, pulsing animation during playback
- **Volume Slider:** Horizontal, muted track, primary accent fill
- **Control Buttons:** 44x44px, icon + label, secondary accent for skip/prev, muted for stop

## Motion & Animation
- **Transitions:** 0.3s cubic-bezier(0.4, 0, 0.2, 1) for all interactive elements
- **Play Button:** pulse-glow 2s infinite when streaming
- **Card Interactions:** shadow-card on hover, smooth slide-up entrance
- **Volume Slider:** smooth value change feedback

## Constraints
- NO gradients. Depth via elevation & saturation only.
- NO generic dark-mode greys. Every neutral uses slight hue bias (240° / cool).
- NO rounded corners beyond 12px (except full circles for buttons).
- NO animations without purpose. Motion communicates state change only.
- Minimum 5:1 contrast on interactive elements; 4.5:1 for secondary text.

## Signature Detail
Warm gold accent + cool cyan secondary creates a balanced tension that feels high-end without flash. Gold signals "broadcast/warm/live" while cyan provides modern, technical cool. The deep background with card lift creates subtle depth that supports long listening sessions without fatigue.
