import { NextResponse } from 'next/server'

// Horaires de marée du Shom pour Arcachon (Jetée d'Eyrac).
// La vignette du Shom est un script qui écrit un cadre dans la page : elle ne
// s'affiche pas dans le tableau de bord (cadre blanc). On lit donc ses horaires
// ici, côté serveur, et le widget les affiche à notre style.
const VIGNETTE_SRC = 'https://services.data.shom.fr/hdm/vignette/petite/ARCACHON_EYRAC?locale=fr'

// Le Shom met à jour une fois par jour : une heure de cache suffit.
export const revalidate = 3600

type Maree = { type: 'PM' | 'BM'; heure: string; hauteur: string; coeff: string | null }
type Jour = { date: string; marees: Maree[] }

function parse(js: string): Jour[] {
  // Remet bout à bout le HTML écrit par document.write('…').
  const html = Array.from(js.matchAll(/document\.write\('(.*)'\);/g))
    .map(m => m[1].replace(/\\"/g, '"').replace(/\\'/g, "'"))
    .join('\n')
  const jours: Jour[] = []
  for (const table of html.split(/<table[^>]*>/).slice(1)) {
    const date = table.match(/<th colspan="4">\s*([^<]+?)\s*<\/th>/)?.[1]
    if (!date) continue
    const marees: Maree[] = []
    for (const tr of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const tds = Array.from(tr[1].matchAll(/<td>\s*([\s\S]*?)\s*<\/td>/g)).map(t => t[1].trim())
      if (tds.length !== 4 || (tds[0] !== 'PM' && tds[0] !== 'BM')) continue
      marees.push({
        type: tds[0],
        heure: tds[1],
        hauteur: tds[2],
        coeff: /^\d+$/.test(tds[3]) ? tds[3] : null,
      })
    }
    if (marees.length) jours.push({ date, marees })
  }
  return jours
}

export async function GET() {
  try {
    const res = await fetch(VIGNETTE_SRC, { next: { revalidate } })
    if (!res.ok) return NextResponse.json({ ok: false, reason: `shom-${res.status}` })
    const jours = parse(await res.text())
    if (!jours.length) return NextResponse.json({ ok: false, reason: 'format' })
    return NextResponse.json({ ok: true, jours })
  } catch {
    return NextResponse.json({ ok: false, reason: 'error' })
  }
}
