'use client';

import { usePathname as usePathnameDoNext } from 'next/navigation';

export * from 'next/navigation';

/** O site estático termina os caminhos em "/"; o app compara sem ela. */
export function usePathname(): string {
  return usePathnameDoNext().replace(/(.)\/$/, '$1');
}
