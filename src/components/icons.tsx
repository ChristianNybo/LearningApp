const props = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export const HomeIcon = () => (
  <svg {...props} className="size-7">
    <path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6" />
  </svg>
);

export const BlockIcon = () => (
  <svg {...props} className="size-7">
    <path d="m12 2.5 8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25 12 12l8.5-4.75M12 12v9.5" />
  </svg>
);

export const PickaxeIcon = () => (
  <svg {...props} className="size-7">
    <path d="M4 20 14.5 9.5M8 3.5c6-.8 11.7 4.5 12.5 12.5C18 11.5 13.5 6.5 8 3.5z" />
  </svg>
);
