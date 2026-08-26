---
name: BRICC Festival 2026 Reviewer App
description: Reviewer portal for BRICC Festival 2026 (Phase 1 + Phase 2 evaluations)
colors:
  neutral-0: "#FDFCFB"
  neutral-1: "#F5F5F4"
  neutral-2: "#E7E5E4"
  neutral-9: "#1C1917"
  accent: "#2563EB"
  danger: "#DC2626"
  success: "#16A34A"
  warning: "#EA580C"
typography:
  display:
    fontFamily: "Outfit"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.2px"
  headline:
    fontFamily: "Outfit"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.1px"
  title:
    fontFamily: "Sarabun"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0px"
  body:
    fontFamily: "Sarabun"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0px"
  label:
    fontFamily: "Lato"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "1.8px"
rounded:
  sm: "14px"
  md: "24px"
  lg: "32px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.neutral-9}"
    textColor: "{colors.neutral-0}"
    rounded: "{rounded.md}"
    padding: "18px 20px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.neutral-0}"
    rounded: "{rounded.md}"
    padding: "18px 20px"
  input:
    backgroundColor: "{colors.neutral-0}"
    textColor: "{colors.neutral-9}"
    rounded: "{rounded.sm}"
    padding: "16px 18px"
---

# Design System: BRICC Festival 2026 Reviewer App

## 1. Overview

**Creative North Star: "Warm Authority"**

A reviewer tool that feels serious and dependable in a high-pressure environment, but never cold. It should read clearly in bright venues, remain stable under quick taps, and reward focus with calm, predictable interactions.

This system uses restrained neutrals for continuity and speed, with one signature accent color used sparingly to orient the reviewer: primary actions, current step, and critical highlights. Decorative treatment is allowed only when it supports clarity, never for spectacle.

**Key Characteristics:**
- fast to scan
- confident, not loud
- warm Thai-first language
- one accent, used intentionally

## 2. Colors

Neutrals carry the surface; the accent is for orientation.

### Primary
- **Signature Accent** ({colors.accent}): primary CTA, selected states, progress indicators.

### Neutral
- **Paper White** ({colors.neutral-0}): main background and form surfaces.
- **Soft Stone** ({colors.neutral-1}): secondary backgrounds, section fills.
- **Stone Border** ({colors.neutral-2}): dividers, input borders.
- **Ink** ({colors.neutral-9}): core text and primary buttons.

### Named Rules (optional, powerful)
**The No-Heavy-Gradient Rule.** Gradients are prohibited as decorative background treatment. Use solid fills and subtle tonal steps only.

## 3. Typography

**Thai UI Font:** Sarabun
**English UI Font:** Outfit (headings) + Lato (labels, numbers)

**Character:** Sarabun keeps Thai readable and warm; Outfit gives English headings a modern, confident voice without looking playful.

### Hierarchy
- **Display**: app title moments only.
- **Headline**: screen titles and key section headers.
- **Title**: Thai section headings, dense content headers.
- **Body**: all Thai paragraphs, form helper text.
- **Label**: uppercase micro-labels, chips, metadata.

### Named Rules (optional)
**The Thai-First Rule.** Any Thai sentence uses Sarabun. English headings may use Outfit only when the content is primarily English.

## 4. Elevation

Mostly flat. Depth is created by tonal layering and clean borders; shadows appear only for interactive emphasis (e.g., prominent CTA on light surfaces).

## 5. Components

### Buttons
- **Primary**: Ink fill with white text, rounded medium.
- **Secondary**: neutral surface with border, same padding.
- **Danger**: red tint backgrounds only for destructive actions.

### Inputs / Fields
- Light surface, soft border, clear focus state (border color shift to accent).

### Navigation
- Stable, consistent labels, avoid decorative backgrounds.

## 6. Do's and Don'ts

### Do:
- **Do** keep screens scannable with strong hierarchy and short copy.
- **Do** reserve the accent color for orientation and action.
- **Do** keep Thai body text in Sarabun for readability.

### Don't:
- **Don't** use “gradient จัด” or decorative gradients on major surfaces.
- **Don't** stack multiple cards inside cards.
- **Don't** add motion that interrupts scoring workflows.
