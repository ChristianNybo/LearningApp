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

export const PlusIcon = () => (
  <svg {...props} strokeWidth={3.4} className="size-6">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const CloseIcon = () => (
  <svg {...props} strokeWidth={3} className="size-6">
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const SpeakerIcon = () => (
  <svg {...props} className="size-8">
    <path d="M4 9.5v5h3.5L13 19V5L7.5 9.5zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />
  </svg>
);

export const GearIcon = () => (
  <svg {...props} className="size-7">
    <circle cx="12" cy="12" r="3.2" />
    <circle cx="12" cy="12" r="6.6" />
    <path d="M12 2.6v2.8M12 18.6v2.8M2.6 12h2.8M18.6 12h2.8M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M5.4 18.6l1.9-1.9M16.7 7.3l1.9-1.9" />
  </svg>
);

export const WalkerIcon = () => (
  <svg {...props} className="size-7">
    <circle cx="13" cy="4" r="1.8" />
    <path d="m13 9-1.5 6 3.5 3 1 4M11.5 15 9 21.5M13 9l-4 2-1 3.5M13 9l2.5 3.5 3 .5" />
  </svg>
);

/** The grid seen from above. */
export const OverviewIcon = () => (
  <svg {...props} className="size-7">
    <path d="m12 5 9.5 6.5L12 18l-9.5-6.5zM7.25 8.25l9.5 6.5M16.75 8.25l-9.5 6.5" />
  </svg>
);

/** A stack of pictures: the builds. */
export const BuildsIcon = () => (
  <svg {...props} className="size-7">
    <rect x="3" y="7.5" width="14.5" height="13" rx="2.5" />
    <path d="M7 4h11a3 3 0 0 1 3 3v9.5M3.5 17.5l4-4 3 3 2-2 4.5 4.5" />
  </svg>
);

export const CheckIcon = () => (
  <svg {...props} strokeWidth={3.6} className="size-5">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

/** A shop front with an awning. */
export const ShopIcon = () => (
  <svg {...props} className="size-7">
    <path d="M4.5 11v9h15v-9M3 8.5 5 4h14l2 4.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5" />
  </svg>
);

export const TurnIcon = () => (
  <svg {...props} className="size-7">
    <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 3.5v5h5" />
  </svg>
);

/** Arrows in all four directions. */
export const MoveIcon = () => (
  <svg {...props} className="size-7">
    <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
  </svg>
);

/** Two houses side by side. */
export const TownIcon = () => (
  <svg {...props} className="size-8">
    <path d="M3 20v-8l4.5-4 4.5 4v8zM12 20h9V8l-4.5-4L12 8v4M6.5 20v-4h2v4M15.5 11h2M15.5 15h2" />
  </svg>
);
