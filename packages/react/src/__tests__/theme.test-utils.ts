export type Device = Record<string, string>;

const DEFAULTS: Device = { 'forced-colors': 'none', 'prefers-reduced-motion': 'no-preference' };

/**
 * The CSS with its states and its media queries as something a test can set: `data-simulate-hover`,
 * `-active` and `-focus-visible` on the element, and the features of the device. An attribute has the
 * specificity of a pseudo-class, so the same rules win.
 */
export const simulate = (css: string, device: Device): string =>
  css
    .replace(/:(hover|active|focus-visible)\b/g, '[data-simulate-$1]')
    // Set by the component, so a test cannot.
    .replaceAll('[data-active]', '[data-simulate-active]')
    .replaceAll(
      '@media print',
      device.media === 'print' ? '@media (min-width: 0px)' : '@media (max-width: 0px)',
    )
    .replace(
      /\((hover|pointer|forced-colors|prefers-reduced-motion): ([\w-]+)\)/g,
      (_, name, value) =>
        ({ ...DEFAULTS, ...device })[name] === value ? '(min-width: 0px)' : '(max-width: 0px)',
    );
