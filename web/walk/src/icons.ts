const drawings:Record<string,string>={
  tea:'M3 12h16c0 5-3 8-8 8s-8-3-8-8Zm16 1h1a2 2 0 0 1 0 4h-2M5 22h12M7 9c-3-3 3-3 0-6m5 5c-3-3 3-3 0-6m5 7c-3-3 3-3 0-6',
  drum:'M8 3h8v3c6 2 6 9 0 15H8C2 15 2 8 8 6ZM7 4H4a2 3 0 0 0 1 5m12-5h3a2 3 0 0 1-1 5M4 11h16M5 14h14',
  orbit:'M6 8c-6 2-5 6 2 7m-1-3 2 3-3 2m11-2c7-2 6-5-1-7m1 3-2-3 3-2M12 3c-4 4-4 14 0 18 4-4 4-14 0-18Z',
  boat:'M2 13h20l-3.3 5H5L2 13ZM6 13V9.6A4.6 4.6 0 0 1 10.6 5H14a4 4 0 0 1 4 4v4M10 5q4.5 0 4.5 4v4M2 21q2-1.5 4 0t4 0 4 0 4 0 4 0',
  down:'M6 9l6 6 6-6',
  north:'M12 3 4 21l8-4 8 4Z M12 3v14',
  journal:'M12 6C10 4 6 3.7 2 4.6V19c3.6-.8 7-.5 10 1.4 3-1.9 6.4-2.2 10-1.4V4.6c-4-.9-8-.6-10 1.4v14.4M6 9l3 .6m6-.2 3-.6M6 13l3 .6',
  map:'M2 5 9 2.8l6 2.3L22 3v16l-7 2.3L9 19l-7 2Zm7-2v16m6-14v16M4 14l2-3 3 2 3-4 3 3 4-2',
  mute:'M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
  audio:'M11 4 5 9H2v6h3l6 5ZM15 8q4 4 0 8m3-11q7 7 0 14',
  adjust:'M3 7h11m5 0h2M3 17h3m5 0h10M14 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M6 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  help:'M21.3 12A9.3 9.3 0 1 1 2.7 12a9.3 9.3 0 1 1 18.6 0ZM9 9a3 3 0 1 1 4.56 2.55Q12 12.5 12 14m0 3h.01',
  eye:'M1.5 12s3.7-7 10.5-7 10.5 7 10.5 7-3.7 7-10.5 7-10.5-7-10.5-7ZM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0Z',
  full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  close:'M5 5l14 14M19 5 5 19',check:'M4 12l5 5L20 6',
  stamp:'M4 16h16v4H4zM8 16l3-5V9a3 3 0 1 1 2 0v2l3 5M5 22h14',
  route:'M7 18c8 1 7-6 12-6M7 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM13 6.5a4 4 0 1 1 8 0c0 2.7-4 6.3-4 6.3S13 9.2 13 6.5ZM17 6h.01',
  star:'M12 2q1.7 8.4 10 10-8.3 1.6-10 10Q10.4 13.6 2 12q8.4-1.6 10-10Z',
  replay:'M4 10a8 8 0 1 1 .4 5M4 4v6h6',
  home:'m2 11 10-8 10 8M5 10v10h14V10m-9 10v-6h4v6',
  picture:'M2 4h20v16H2ZM2 17l6-6 5 5 3-3 6 6M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z'
}
export function icon(id:string){
  return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.62" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${drawings[id]}"/></svg>`
}
