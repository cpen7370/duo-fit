import { daysBetween, today } from './dates';

export function countdown(target: string, from = today()) {
  const days = daysBetween(from, target);
  const weeks = Math.floor(Math.max(days, 0) / 7);
  const rest = Math.max(days, 0) % 7;
  let label: string;
  if (days > 1) label = `${days} days to go`;
  else if (days === 1) label = 'Tomorrow!';
  else if (days === 0) label = 'Today is the day!';
  else label = `${-days} days ago`;
  const detail = days > 0 ? `${weeks} weeks and ${rest} days` : '';
  return { days, weeks, rest, label, detail };
}
