import { z } from 'zod';

export const publicationSchema = z.object({
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  draft: z.boolean().default(false),
}).refine(({ pubDate, updatedDate }) => !updatedDate || updatedDate >= pubDate, {
  message: 'updatedDate cannot precede pubDate',
  path: ['updatedDate'],
});

export function isPublished({ draft, pubDate }, now = new Date()) {
  return !draft && pubDate <= now;
}

/** @param {{ pubDate: Date, updatedDate?: Date }} dates */
export function modifiedDate({ pubDate, updatedDate }) {
  return (updatedDate ?? pubDate).toISOString();
}

const formatter = (month) => new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month, day: 'numeric', timeZone: 'UTC',
});
const longDate = formatter('long');
const shortDate = formatter('short');

export function formatPostDate(date, short = false) {
  return (short ? shortDate : longDate).format(date);
}
