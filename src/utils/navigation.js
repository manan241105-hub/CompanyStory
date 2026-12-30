export const NAV_GAP = 20;
export const navigationOffset = headerHeight => Math.ceil(headerHeight) + NAV_GAP;
export const scrollTarget = (top, scrollY, offset, pageHeight, viewportHeight) =>
  Math.max(0, Math.min(top + scrollY - offset, Math.max(0, pageHeight - viewportHeight)));

// Section positions are measured against the sticky header's lower edge.
export function activeSection(positions, offset, scrollY, pageHeight, viewportHeight) {
  if (scrollY <= 2) return 'overview';
  if (pageHeight > viewportHeight + 3 && scrollY + viewportHeight >= pageHeight - 3) return 'filings';
  let active = 'overview';
  for (const section of positions) if (section.top <= offset + 3) active = section.id;
  return active;
}
