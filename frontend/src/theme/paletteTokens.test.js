import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPONENT_RADII, THEME_SHAPE, getPaletteTokens } from './paletteTokens.js';

function hexToRgb(hex) {
  const normalized = hex.replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : normalized;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

test('light mode preserves core brand palette and surfaces', () => {
  const { palette, surfaces } = getPaletteTokens('light');

  assert.equal(palette.primary.main, '#0284c7');
  assert.equal(palette.primary.light, '#e0f2fe');
  assert.equal(palette.primary.dark, '#0369a1');
  assert.equal(palette.background.default, '#ffffff');
  assert.equal(palette.background.paper, '#ffffff');
  assert.equal(surfaces.actionButton.bg, '#ffffff');
  assert.equal(surfaces.actionButton.hoverBg, '#f8fbff');
  assert.equal(surfaces.accentCard.bg, '#e0f2fe');
});

test('dark mode uses eye-friendly graphite surfaces and accessible contrast', () => {
  const { palette, surfaces } = getPaletteTokens('dark');

  // Avoid pure white halation on dark surfaces while keeping strong readability
  assert.notEqual(palette.text.primary.toLowerCase(), '#ffffff');
  assert.ok(
    contrastRatio(palette.text.primary, palette.background.default) >= 10,
    'primary text on canvas should have strong contrast',
  );
  assert.ok(
    contrastRatio(palette.text.primary, surfaces.actionButton.bg) >= 9,
    'primary text on action button should have strong contrast',
  );
  assert.ok(
    contrastRatio(palette.text.secondary, surfaces.actionButton.bg) >= 4.5,
    'secondary text on action button must meet WCAG AA',
  );
  assert.ok(
    contrastRatio(palette.primary.main, palette.background.paper) >= 4.5,
    'primary accent on paper must meet WCAG AA',
  );
  assert.ok(
    contrastRatio(palette.primary.contrastText, palette.primary.main) >= 4.5,
    'primary contrastText on primary.main must meet WCAG AA',
  );
  assert.ok(
    contrastRatio(palette.primary.contrastText, palette.primary.dark) >= 4.5,
    'primary contrastText on primary.dark hover must meet WCAG AA',
  );
});

test('dark mode action buttons elevate clearly over canvas and brighten on hover', () => {
  const { palette, surfaces } = getPaletteTokens('dark');
  const { actionButton } = surfaces;

  assert.match(actionButton.bg, /^#[0-9a-f]{6}$/i, 'resting bg must be opaque hex');
  assert.match(actionButton.hoverBg, /^#[0-9a-f]{6}$/i, 'hover bg must be opaque hex, not low-alpha');

  const canvasLum = relativeLuminance(palette.background.default);
  const paperLum = relativeLuminance(palette.background.paper);
  const buttonLum = relativeLuminance(actionButton.bg);
  const hoverLum = relativeLuminance(actionButton.hoverBg);

  assert.ok(paperLum > canvasLum, 'paper surface must be lighter than canvas');
  assert.ok(buttonLum > paperLum, 'interactive action button must be lighter than base paper');
  assert.ok(hoverLum > buttonLum, 'hover state must be brighter than resting button');
  assert.ok(
    contrastRatio(actionButton.arrowColor, actionButton.bg) >= 3.5,
    'resting arrow icon must be clearly visible on button',
  );
});

test('dark mode accent card avoids blinding light backgrounds while preserving readable text', () => {
  const { surfaces } = getPaletteTokens('dark');
  const { accentCard } = surfaces;

  assert.ok(
    relativeLuminance(accentCard.bg) < 0.08,
    'dark accent card background must stay dark and comfortable',
  );
  assert.ok(
    contrastRatio(accentCard.titleColor, accentCard.bg) >= 7,
    'accent card title must have high contrast',
  );
  assert.ok(
    contrastRatio(accentCard.subtitleColor, accentCard.bg) >= 4.5,
    'accent card subtitle must meet WCAG AA',
  );
  assert.ok(
    contrastRatio(accentCard.activeChipColor, accentCard.activeChipBg) >= 4.5,
    'active chip text must meet WCAG AA',
  );
});

test('global theme shape uses MUI 4px base unit so numeric borderRadius multipliers stay compact', () => {
  assert.equal(THEME_SHAPE.borderRadius, 4);
  assert.equal(THEME_SHAPE.borderRadius * 2, 8);
  assert.equal(THEME_SHAPE.borderRadius * 3, 12);
  assert.equal(THEME_SHAPE.borderRadius * 4, 16);

  assert.equal(COMPONENT_RADII.chip, 6);
  assert.equal(COMPONENT_RADII.button, 10);
  assert.equal(COMPONENT_RADII.input, 10);
  assert.equal(COMPONENT_RADII.card, 12);
  assert.equal(COMPONENT_RADII.paper, 12);
  assert.equal(COMPONENT_RADII.dialog, 12);
});
