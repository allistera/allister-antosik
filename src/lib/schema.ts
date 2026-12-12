import { site, description } from './site.mjs';
import { modifiedDate } from './publication.mjs';

export const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  url: site.url,
  email: site.email,
  jobTitle: site.role,
  address: {
    '@type': 'PostalAddress',
    addressLocality: site.city,
    addressRegion: site.country,
    addressCountry: 'GB',
  },
  sameAs: [
    site.github,
    site.linkedin,
  ],
  image: `${site.url}/logo.png`,
  description,
};

export function blogPostingSchema(opts: {
  title: string;
  description: string;
  url: string;
  pubDate: Date;
  updatedDate?: Date;
  tags?: string[];
  image?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: opts.title,
    description: opts.description,
    url: opts.url,
    datePublished: opts.pubDate.toISOString(),
    dateModified: modifiedDate(opts),
    author: {
      '@type': 'Person',
      name: site.name,
      url: site.url,
      email: site.email,
    },
    publisher: {
      '@type': 'Person',
      name: site.name,
      url: site.url,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': opts.url,
    },
    ...(opts.image
      ? { image: opts.image.startsWith('http') ? opts.image : `${site.url}${opts.image}` }
      : { image: `${site.url}${site.image}` }),
    ...(opts.tags?.length ? { keywords: opts.tags.join(', ') } : {}),
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: site.url,
    description,
    author: personSchema,
  };
}
