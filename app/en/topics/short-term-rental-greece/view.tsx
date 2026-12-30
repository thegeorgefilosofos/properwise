import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { topicEn } from '@/lib/i18n/en/topics';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { TopicPageEn } from '../TopicPageEn';

// Ο κόμβος /thema/vraxyxronia-misthosi στα αγγλικά. Το κείμενο: app/en/topics/TopicPageEn.tsx.
const SLUG = 'vraxyxronia-misthosi';
const TOPIC = topicEn(SLUG);

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TOPIC.title, description: TOPIC.desc, url: siteUrl(TOPIC.href), image: shareImage('en-topic-short-term-rental-greece') });
}

export default function Page() {
  return <TopicPageEn slug={SLUG} />;
}
