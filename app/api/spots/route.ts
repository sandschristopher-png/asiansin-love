import { getSpots } from '@/lib/board/data';
import { isCitySlug } from '@/lib/markets';

export const dynamic = 'force-dynamic';

/** Public spots (cafes, parks, restaurants) for search and pickers. */
export async function GET(req: Request) {
  const city = new URL(req.url).searchParams.get('city');
  const spots = await getSpots(isCitySlug(city) ? city : null);
  return Response.json({ spots }, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } });
}
