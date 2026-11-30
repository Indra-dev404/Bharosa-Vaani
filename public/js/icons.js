// Bharosa Vaani - small line icons, drawn here so no image files are needed.
// All original artwork. Each entry is the inside of a 24x24 SVG.

const STROKE = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

export const ICONS = {
  // the eight questions
  name: `<circle cx="12" cy="8" r="3.6" ${STROKE}/><path d="M4.8 20c.6-4 3.5-6.2 7.2-6.2s6.6 2.2 7.2 6.2" ${STROKE}/>`,
  age: `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" ${STROKE}/><path d="M3.5 10h17M8 3v4M16 3v4" ${STROKE}/><path d="M9 15.5l2.2 2.2 4-4.4" ${STROKE}/>`,
  gender: `<circle cx="8" cy="8" r="3" ${STROKE}/><circle cx="16.5" cy="9" r="2.6" ${STROKE}/><path d="M2.8 19.5c.4-3.4 2.4-5.2 5.2-5.2s4.8 1.8 5.2 5.2M14 14.6c.8-.3 1.6-.5 2.5-.5 2.5 0 4.3 1.6 4.7 4.9" ${STROKE}/>`,
  area: `<path d="M12 21.500s6.5-6.3 6.5-11.200a6.5 6.5 0 0 0-13 0c0 4.9 6.5 11.2 6.5 11.200z" ${STROKE}/><circle cx="12" cy="10.2" r="2.4" ${STROKE}/>`,
  problem: `<path d="M4 5.500h16a1.5 1.5 0 0 1 1.5 1.500v9a1.5 1.5 0 0 1-1.5 1.500h-7.500L8 21v-3.500H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.500z" ${STROKE}/><path d="M7.5 10h9M7.5 13.500h6" ${STROKE}/>`,
  days: `<circle cx="12" cy="12" r="8.7" ${STROKE}/><path d="M12 7v5.200l3.4 2.1" ${STROKE}/>`,
  medicines: `<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)" ${STROKE}/><path d="M9.7 8.700l4.6 6.6" ${STROKE}/>`,
  allergy: `<path d="M12 3l8 3v5.500c0 4.7-3.2 8.2-8 9.7-4.8-1.5-8-5-8-9.700V6l8-3z" ${STROKE}/><path d="M12 8v5M12 16.200v.1" ${STROKE}/>`,
  // interface
  check: `<path d="M5 12.500l4.5 4.500L19 7.5" ${STROKE}/>`,
  cross: `<path d="M6.5 6.500l11 11M17.5 6.500l-11 11" ${STROKE}/>`,
  repeat: `<path d="M4.5 12a7.5 7.5 0 0 1 13-5.100L20 9.500M20 4.500v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.100L4 14.500M4 19.500v-5h5" ${STROKE}/>`,
  back: `<path d="M10 6l-6 6 6 6M4.5 12H20" ${STROKE}/>`,
  keyboard: `<rect x="2.5" y="6" width="19" height="12" rx="2" ${STROKE}/><path d="M6 10h.1M9.5 10h.1M13 10h.1M16.5 10h.1M7.5 14.500h9" ${STROKE}/>`,
  mic: `<rect x="9" y="2.5" width="6" height="11.5" rx="3" ${STROKE}/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3.500M8.5 21.500h7" ${STROKE}/>`,
  print: `<path d="M7 8.500V3.500h10v5M7 17.500H4.500a1.5 1.5 0 0 1-1.5-1.500v-6A1.5 1.5 0 0 1 4.5 8.500h15A1.5 1.5 0 0 1 21 10v6a1.5 1.5 0 0 1-1.5 1.500H17" ${STROKE}/><rect x="7" y="13.5" width="10" height="7" ${STROKE}/>`,
  next: `<path d="M14 6l6 6-6 6M19.5 12H4" ${STROKE}/>`,
  edit: `<path d="M4 20l1-4.500L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20zM14.5 6l3 3" ${STROKE}/>`,
  speaker: `<path d="M4 9.500h3.500L12 5.500v13l-4.5-4H4z" ${STROKE}/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" ${STROKE}/>`,
  alert: `<path d="M12 3.500l9.5 16.500h-19L12 3.500z" ${STROKE}/><path d="M12 10v4.500M12 17.200v.1" ${STROKE}/>`,
  doc: `<path d="M6.5 3h8L19 7.500V21H6.500a1.5 1.5 0 0 1-1.5-1.500v-15A1.5 1.5 0 0 1 6.5 3z" ${STROKE}/><path d="M14 3v5h5M8.5 12.500h7M8.5 16h7" ${STROKE}/>`,
};

/** A ready <svg> element for an icon name. */
export function icon(name, className = 'icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  svg.innerHTML = ICONS[name] ?? ''; // fixed strings from this file only
  return svg;
}
