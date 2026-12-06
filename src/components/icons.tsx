import type { ReactNode } from "react";

function Icon({ children, className = "size-4" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      {children}
    </svg>
  );
}
type P = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const PlayIcon = (p: P) => <Icon {...p}><path d="M7 4.5v15l13-7.5z" /></Icon>;
export const PauseIcon = (p: P) => <Icon {...p}><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></Icon>;
export const PrevIcon = (p: P) => <Icon {...p}><path d="M6 5h2.5v14H6zM20 5v14L9.5 12z" /></Icon>;
export const NextIcon = (p: P) => <Icon {...p}><path d="M15.500 5H18v14h-2.500zM4 5l10.500 7L4 19z" /></Icon>;
export const BackIcon = (p: P) => <Icon {...p}><path {...stroke} d="M4 12a8 8 0 1 0 2.5-5.8M4 3v4h4" /></Icon>;
export const ForwardIcon = (p: P) => <Icon {...p}><path {...stroke} d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4h-4" /></Icon>;
export const VolumeIcon = ({ level, ...p }: P & { level: number }) => (
  <Icon {...p}>
    <path d="M3 9v6h4l5 4V5L7 9z" />
    {level === 0 ? <path {...stroke} d="m16 9 5 6m0-6-5 6" /> : <path {...stroke} d="M16 9a4 4 0 0 1 0 6" />}
    {level > 0.5 ? <path {...stroke} d="M18.5 6.500a7.500 7.500 0 0 1 0 11" /> : null}
  </Icon>
);
export const ArrowIcon = (p: P) => <Icon {...p}><path {...stroke} d="M5 12h14m-6-6 6 6-6 6" /></Icon>;
export const ExternalIcon = (p: P) => <Icon {...p}><path {...stroke} d="M8 16 17 7m-8 0h8v8" /></Icon>;
export const DownloadIcon = (p: P) => <Icon {...p}><path {...stroke} d="M12 4v11m-5-5 5 5 5-5M5 20h14" /></Icon>;
export const LinkIcon = (p: P) => <Icon {...p}><path {...stroke} d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></Icon>;
export const CheckIcon = (p: P) => <Icon {...p}><path {...stroke} d="m5 12.5 4.5 4.5L19 7.5" /></Icon>;
export const CloseIcon = (p: P) => <Icon {...p}><path {...stroke} d="M6 6l12 12M18 6 6 18" /></Icon>;
export const StarIcon = (p: P) => <Icon {...p}><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" /></Icon>;
export const ShareIcon = (p: P) => <Icon {...p}><path {...stroke} d="M5 12v7h14v-7M12 3v12M8 7l4-4 4 4" /></Icon>;
export const ChevronDownIcon = (p: P) => <Icon {...p}><path {...stroke} d="m6 9 6 6 6-6" /></Icon>;
export const RssIcon = (p: P) => <Icon {...p}><path {...stroke} d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" /><circle cx="6" cy="18" r="1.6" /></Icon>;
