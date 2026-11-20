import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Experience from '../../src/Experience';
import SeasonalWorld from '../../src/SeasonalWorld';
import { brands } from '../../src/data';
import { seasonalCollections, type Season } from '../../src/seasonalData';

const rose = brands.find(brand => brand.id === 'serein')!;
const sections = {
  explore: 'Explore', collection: 'Objects', studio: 'Studio', materials: 'Materials',
  process: 'Process', commission: 'Custom printing', contact: 'Contact',
};
const seasons: Season[] = ['christmas', 'midnight'];
type PageProps = { params: Promise<{ path: string[] }> };

function routesFor(collection?: Season) {
  const prefix = collection ? [collection] : [];
  const products = collection ? seasonalCollections[collection].studies : rose.products;
  return [
    ...(collection ? [{ path: prefix }] : []),
    ...Object.keys(sections).map(section => ({ path: [...prefix, section] })),
    ...products.map(product => ({ path: [...prefix, 'object', product.id] })),
  ];
}

export const dynamicParams = false;

export function generateStaticParams() {
  return [...routesFor(), ...seasons.flatMap(season => routesFor(season))];
}

function resolve(path: string[]) {
  const season = seasons.find(name => name === path[0]);
  const route = season ? path.slice(1) : path;
  const [section, id] = route;
  const products = season ? seasonalCollections[season].studies : rose.products;
  const product = products.find(item => item.id === id);
  if (section === 'object' ? route.length !== 2 || !product
      : route.length > 1 || (section && !Object.hasOwn(sections, section))) notFound();
  const heading = section === 'object' ? product?.name : sections[section as keyof typeof sections];
  const collection = season ? seasonalCollections[season].name : 'Rosé';
  return { season, route, title: heading ? collection + ' / ' + heading : collection };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return { title: resolve((await params).path).title };
}

export default async function CollectionPage({ params }: PageProps) {
  const { season, route } = resolve((await params).path);
  return season ? <SeasonalWorld season={season} path={route} /> : <Experience brandId="serein" path={route} />;
}
