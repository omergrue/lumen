type IconName =
  | "home"
  | "broom"
  | "disk"
  | "rocket"
  | "file"
  | "copy"
  | "sun"
  | "moon"
  | "shield"
  | "check"
  | "folder"
  | "undo"
  | "power"
  | "search"
  | "arrow"
  | "wrench"
  | "back"
  | "play"
  | "ruler"
  | "scale"
  | "thermometer"
  | "flask"
  | "gauge"
  | "clock"
  | "calendar"
  | "database"
  | "bolt"
  | "angle"
  | "type"
  | "code"
  | "braces"
  | "hash"
  | "key"
  | "link"
  | "palette"
  | "star"
  | "dice"
  | "coin"
  | "percent"
  | "calculator"
  | "shapes"
  | "heart"
  | "droplet"
  | "flame"
  | "run"
  | "banknote"
  | "chart"
  | "receipt"
  | "monitor"
  | "cpu"
  | "memory"
  | "drive"
  | "battery"
  | "wifi"
  | "terminal"
  | "list"
  | "mail"
  | "image"
  | "music"
  | "video"
  | "trash"
  | "lock"
  | "car"
  | "square"
  | "sort"
  | "shuffle"
  | "sliders"
  | "globe";

const paths: Record<IconName, string[]> = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5", "M10 21v-6h4v6"],
  broom: ["M4 20c2.5-1 5-3.5 6-6l4 4c-2.5 1-5.5 2-10 2Z", "M10 14l6-9 4 3-7 8", "m14 10 2 2"],
  disk: ["M3 6h18v12H3z", "M7 10h.01", "M7 14h.01", "M17 15h2"],
  rocket: ["M12 2c3.5 2.5 5 6 5 10l-2 2H9l-2-2c0-4 1.5-7.5 5-10Z", "M9 14l-3 3 3 1", "M15 14l3 3-3 1", "M12 10a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z", "M10.5 19c0 1.5-.8 2.5-2.5 3"],
  file: ["M6 2h8l4 4v16H6z", "M14 2v4h4", "M9 13h6", "M9 17h6"],
  copy: ["M8 8h11v12H8z", "M5 16H4V4h11v1"],
  sun: ["M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z", "M12 1v2", "M12 21v2", "M4.2 4.2l1.4 1.4", "M18.4 18.4l1.4 1.4", "M1 12h2", "M21 12h2", "M4.2 19.8l1.4-1.4", "M18.4 5.6l1.4-1.4"],
  moon: ["M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"],
  shield: ["M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5l-8-3Z", "m8.5 12 2.4 2.4 4.6-4.8"],
  check: ["m5 12.5 4.5 4.5L19 7.5"],
  folder: ["M3 6h6l2 2h10v11H3z"],
  undo: ["M4 9h11a5 5 0 0 1 0 10H8", "M8 5 4 9l4 4"],
  power: ["M12 3v9", "M6.5 6.5a8 8 0 1 0 11 0"],
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "m20 20-4-4"],
  arrow: ["M5 12h14", "m13 6 6 6-6 6"],
  wrench: ["M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6l-3 3-2.4-2.4 3-3Z"],
  back: ["M19 12H5", "m11 6-6 6 6 6"],
  play: ["M7 4.5v15l12-7.5-12-7.5Z"],
  ruler: ["M4 16 16 4l4 4L8 20z", "m7 13 2 2", "m10 10 2 2", "m13 7 2 2"],
  scale: ["M12 4v16", "M5 20h14", "M6 8h12", "M6 8l-3 5h6L6 8Z", "M18 8l-3 5h6l-3-5Z"],
  thermometer: ["M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0Z", "M12 10v6"],
  flask: ["M9 3h6", "M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3", "M8 15h8"],
  gauge: ["M4 17a8 8 0 1 1 16 0", "M12 17l4-5", "M12 17h.01"],
  clock: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M12 7v5l3 2"],
  calendar: ["M4 6h16v14H4z", "M8 3v4", "M16 3v4", "M4 10h16"],
  database: ["M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z", "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"],
  bolt: ["M13 2 4 14h6l-1 8 9-12h-6l1-8Z"],
  angle: ["M4 20h16", "M4 20 16 6", "M11 20a9 9 0 0 0-2-5.6"],
  type: ["M5 6V4h14v2", "M12 4v16", "M9 20h6"],
  code: ["m8 8-4 4 4 4", "m16 8 4 4-4 4", "m13.5 5-3 14"],
  braces: ["M8 4H6v6l-2 2 2 2v6h2", "M16 4h2v6l2 2-2 2v6h-2"],
  hash: ["M5 9h14", "M5 15h14", "M10 4 8 20", "M16 4l-2 16"],
  key: [
    "M15.5 3.5a5.5 5.5 0 1 0-5 8.2L4 18v3h3l1.5-1.5V17H11l2-2a5.5 5.5 0 0 0 2.5-11.5Z",
    "M15 8h.01",
  ],
  link: [
    "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5",
    "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5",
  ],
  palette: [
    "M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2 1-2H17a4 4 0 0 0 4-4c0-5-4-10-9-10Z",
    "M7.5 11h.01",
    "M10 7h.01",
    "M14.5 7.5h.01",
    "M17.5 11.5h.01",
  ],
  star: ["m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8L12 3Z"],
  dice: ["M4 4h16v16H4z", "M8 8h.01", "M16 8h.01", "M12 12h.01", "M8 16h.01", "M16 16h.01"],
  coin: [
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
    "M12 7v10",
    "M14.5 9.5c-.6-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-1.9-.5-2.5-1.5",
  ],
  percent: ["M6 18 18 6", "M7.5 5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z", "M16.5 14.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"],
  calculator: [
    "M6 3h12v18H6z",
    "M9 7h6",
    "M9 11h.01",
    "M12 11h.01",
    "M15 11h.01",
    "M9 14h.01",
    "M12 14h.01",
    "M15 14h.01",
    "M9 17h.01",
    "M12 17h.01",
    "M15 17h.01",
  ],
  shapes: ["M4 4h7v7H4z", "M16.5 12.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z", "M19 2l4 7h-8l4-7Z"],
  heart: ["M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.7-7 10-7 10Z"],
  droplet: ["M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"],
  flame: ["M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12 6 15a6 6 0 0 0 6 6Z"],
  run: ["M13 4a1.5 1.5 0 1 0 .01 0Z", "M8 21l3-6-2-4 4-3 2 4 3 1", "M9 11 6 14"],
  banknote: ["M3 6h18v12H3z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", "M6 9h.01", "M18 15h.01"],
  chart: ["M4 20h16", "M7 16v-5", "M12 16V7", "M17 16v-8"],
  receipt: ["M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3Z", "M9 8h6", "M9 12h6"],
  monitor: ["M3 5h18v11H3z", "M8 20h8", "M12 16v4"],
  cpu: [
    "M7 7h10v10H7z",
    "M4 10h3",
    "M4 14h3",
    "M17 10h3",
    "M17 14h3",
    "M10 4v3",
    "M14 4v3",
    "M10 17v3",
    "M14 17v3",
  ],
  memory: ["M3 8h18v8H3z", "M7 8v8", "M11 8v8", "M15 8v8", "M19 16v3", "M6 16v3", "M10 16v3", "M14 16v3"],
  drive: ["M3 13h18v5H3z", "M3 13l3-7h12l3 7", "M7 16h.01", "M17 16h.01"],
  battery: ["M3 8h16v8H3z", "M21 11v2", "M6 11v2", "M9 11v2"],
  wifi: ["M2 8.5a15 15 0 0 1 20 0", "M5.5 12a10 10 0 0 1 13 0", "M9 15.5a5 5 0 0 1 6 0", "M12 19h.01"],
  terminal: ["M3 5h18v14H3z", "m7 9 3 3-3 3", "M12 15h5"],
  list: ["M8 6h12", "M8 12h12", "M8 18h12", "M4 6h.01", "M4 12h.01", "M4 18h.01"],
  mail: ["M3 6h18v12H3z", "m3 7 9 6 9-6"],
  image: ["M3 5h18v14H3z", "M8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z", "m21 15-5-4-9 8"],
  music: ["M9 18V5l11-2v13", "M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
  video: ["M3 6h12v12H3z", "m15 10 6-3v10l-6-3"],
  trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 14h10l1-14", "M10 11v6", "M14 11v6"],
  lock: ["M6 11h12v10H6z", "M8 11V8a4 4 0 0 1 8 0v3"],
  car: ["M5 16V11l2-5h10l2 5v5H5Z", "M5 16v3H8v-3", "M16 16v3h3v-3", "M7.5 13h.01", "M16.5 13h.01", "M7 11h10"],
  square: ["M4 4h16v16H4z"],
  sort: ["M4 7h10", "M4 12h7", "M4 17h4", "M17 5v14", "m14 16 3 3 3-3"],
  shuffle: [
    "M4 6h3c5 0 5 12 10 12h3",
    "M4 18h3c1.5 0 2.5-1 3.5-2.5",
    "M15 6h5",
    "m17 3 3 3-3 3",
    "m17 15 3 3-3 3",
  ],
  sliders: ["M4 7h10", "M18 7h2", "M4 17h2", "M10 17h10", "M15 4v6", "M7 14v6"],
  globe: [
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
    "M3 12h18",
    "M12 3c3 3.5 3 14.5 0 18",
    "M12 3c-3 3.5-3 14.5 0 18",
  ],
};

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export type { IconName };
