import 'server-only';

import { cache } from 'react';

import type { Lang } from '@/lib/lang';
import { SLUGS } from '@/lib/orbits';

import { supabase } from './supabase';

const COLUMNS =
  'slug, name_en, name_ar, colour, radius_km, rotation, rotation_unit, revolution, revolution_unit, celsius, gravity, overview_en, structure_en, surface_en, overview_ar, structure_ar, surface_ar, overview_source, structure_source, surface_source';

export const getPlanets = cache(async (lang: Lang) => {
  const { data, error } = await (await supabase()).from('planets').select(COLUMNS).order('position');
  if (error) throw error;
  const isArabic = lang === 'ar';
  return data.flatMap((row) => {
    const slug = SLUGS.find((each) => each === row.slug);
    if (!slug) return [];
    return [
      {
        slug,
        name: isArabic ? row.name_ar : row.name_en,
        colour: row.colour,
        radius: row.radius_km,
        rotation: row.rotation,
        rotationUnit: row.rotation_unit,
        revolution: row.revolution,
        revolutionUnit: row.revolution_unit,
        celsius: row.celsius,
        gravity: row.gravity,
        text: {
          overview: isArabic ? row.overview_ar : row.overview_en,
          structure: isArabic ? row.structure_ar : row.structure_en,
          surface: isArabic ? row.surface_ar : row.surface_en,
        },
        source: { overview: row.overview_source, structure: row.structure_source, surface: row.surface_source },
      },
    ];
  });
});
export type Planet = Awaited<ReturnType<typeof getPlanets>>[number];
/** What the menus, the map and the quiz need of a planet. */
export type PlanetName = Pick<Planet, 'slug' | 'name' | 'colour'>;
export const getNames = async (lang: Lang): Promise<PlanetName[]> =>
  (await getPlanets(lang)).map(({ slug, name, colour }) => ({ slug, name, colour }));

export const getBoard = async () => {
  const { data, error } = await (await supabase()).rpc('board');
  if (error) throw error;
  return data;
};
export type Board = Awaited<ReturnType<typeof getBoard>>;
