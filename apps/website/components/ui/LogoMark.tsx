export interface LogoMarkProps {
  size: number;
}

/** The helmet, in the color of the text around it. `public/favicon.svg` is the same drawing, on a blue square. */
export const LogoMark = ({ size }: LogoMarkProps) => (
  <svg aria-hidden="true" fill="currentColor" height={size} viewBox="0 0 32 32" width={size}>
    <path d="M6 12.3A6.6 6.6 0 0 1 4.1 0.3A6.3 6.3 0 0 0 8.4 7.9A9.4 9.4 0 0 1 23.6 7.9A6.3 6.3 0 0 0 27.9 0.3A6.6 6.6 0 0 1 26 12.3L26 17.6L21.2 14.8L18 16.7L18 19.8L16 21L14 19.8L14 16.7L10.8 14.8L6 17.6ZM14 5.22V3.5L16 2.35L18 3.5V5.22ZM6 19.2L16 25L26 19.2C26 24.6 20.7 27.9 16 31.6C11.3 27.9 6 24.6 6 19.2Z" />
  </svg>
);
