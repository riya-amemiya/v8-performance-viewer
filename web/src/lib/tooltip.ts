import { byId } from './dom';

const GAP = 14;

export function showTooltip(content: Node[], x: number, y: number): void {
  const tooltip = byId('tooltip');
  tooltip.replaceChildren(...content);
  if (!tooltip.matches(':popover-open')) {
    tooltip.showPopover();
  }
  const { width, height } = tooltip.getBoundingClientRect();
  const left = x + GAP + width > window.innerWidth - 8 ? x - GAP - width : x + GAP;
  tooltip.style.left = `${Math.max(8, left)}px`;
  tooltip.style.top = `${Math.min(Math.max(8, y - height / 2), window.innerHeight - height - 8)}px`;
}

export function hideTooltip(): void {
  const tooltip = byId('tooltip');
  if (tooltip.matches(':popover-open')) {
    tooltip.hidePopover();
  }
}
