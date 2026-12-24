'use client';

import { useState } from 'react';
import { SearchBox } from '@/components/site/SearchBox';
import { useMeetupQuery } from '@/lib/client/meetupSearch';

/** On phones the search sits in the menu, so once it is used it stays above the list, where it can be seen and cleared. */
export function BoardSearchRow() {
  const q = useMeetupQuery();
  const [used, setUsed] = useState(false);
  if (q && !used) setUsed(true);
  return used ? <div className="pt-5 md:hidden"><SearchBox /></div> : null;
}
