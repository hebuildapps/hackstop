export interface HackathonItem {
  id: string;
  title: string;
  category: string;
  focus: string;
  dateText: string;
  sortKey: number;
}

const monthMap: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export function parseHackathonDate(dateText: string): number {
  const yearMatch = dateText.match(/\b(20\d{2})\b/);
  if (!yearMatch) return Number.MAX_SAFE_INTEGER;
  const year = Number(yearMatch[1]);

  const monthMatch = dateText.match(
    /(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)/i
  );
  const dayMatch = dateText.match(/\b(\d{1,2})\b/);

  if (monthMatch) {
    const monthKey = monthMatch[1].toLowerCase();
    const month = monthMap[monthKey] ?? 11;
    const day = dayMatch ? Number(dayMatch[1]) : 1;
    return new Date(year, month, day).getTime();
  }

  if (/summer/i.test(dateText)) return new Date(year, 5, 1).getTime();
  if (/spring/i.test(dateText)) return new Date(year, 2, 1).getTime();
  if (/fall|autumn/i.test(dateText)) return new Date(year, 8, 1).getTime();
  if (/winter/i.test(dateText)) return new Date(year, 0, 1).getTime();

  return new Date(year, 11, 31).getTime();
}

export function parseHackathonList(raw: string): HackathonItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let currentCategory = 'General';
  const items: HackathonItem[] = [];

  for (const line of lines) {
    const hasYear = /\b20\d{2}\b/.test(line);
    const hasDash = /—|–/.test(line);

    if (!hasDash && !hasYear) {
      currentCategory = line;
      continue;
    }

    // Important: only split on spaced dashes, so date ranges like 6–8 don't break.
    const parts = hasDash ? line.split(/\s+(?:—|–)\s+/) : [line];

    const title = parts[0]?.trim() || line;
    const focus = parts[1]?.trim() || 'General';
    const dateText =
      parts[2]?.trim() ||
      (hasYear ? line.match(/\b20\d{2}[^,\n]*/)?.[0] ?? 'TBA' : 'TBA');

    items.push({
      id: `${currentCategory}-${title}`,
      title,
      category: currentCategory,
      focus,
      dateText,
      sortKey: parseHackathonDate(dateText),
    });
  }

  return items;
}
