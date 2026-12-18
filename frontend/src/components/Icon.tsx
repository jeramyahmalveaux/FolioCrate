import type { CSSProperties } from 'react';
export type IconName = 'file' | 'image' | 'upload' | 'download' | 'trash' | 'close' | 'search' | 'chevron' | 'clock' | 'storage' | 'arrow' | 'check' | 'logout' | 'eye';
const paths: Record<IconName, string> = {
    file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h6',
    image: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1 M3 17l6-6 4 4 3-3 5 5 M8 7h.01',
    upload: 'M12 16V3 M7 8l5-5 5 5 M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
    download: 'M12 3v13 M7 11l5 5 5-5 M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
    trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
    close: 'M6 6l12 12 M6 18L18 6', search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    chevron: 'M6 9l6 6 6-6', clock: 'M12 7v5l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    storage: 'M3 13l4-9h10l4 9v7H3z M3 13h18 M7 17h.01 M11 17h.01',
    arrow: 'M4 12h16 M14 6l6 6-6 6', check: 'M5 12l4 4L19 6',
    logout: 'M9 4H4v16h5 M9 12h12 M16 7l5 5-5 5',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
};
export default function Icon({ name, size = 22, style }: {
    name: IconName;
    size?: number;
    style?: CSSProperties;
}) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}><path d={paths[name]}/></svg>;
}
