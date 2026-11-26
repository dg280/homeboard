'use client'

import { useEffect, useState } from 'react'

// ── Marée du Bassin d'Arcachon ───────────────────────────────────────────────
// Décision 260927-02 : la marée suit le proche choisi. Ici, un proche dans le
// Bassin → marée officielle SHOM du port de référence Arcachon-Eyrac (Gujan-
// Mestras n'est pas un port SHOM : on n'invente aucun décalage).
// Source : vignette gratuite « Horaires de marées » du SHOM. Conditions
// d'utilisation détaillées non lues à ce jour → vignette derrière un
// interrupteur (NEXT_PUBLIC_SHOM_VIGNETTE=1), lien officiel sinon.

const PORT_URL = 'https://maree.shom.fr/harbor/ARCACHON_EYRAC'
const VIGNETTE_ON = process.env.NEXT_PUBLIC_SHOM_VIGNETTE !== '0'

// Boîte du Bassin (validée par coordonnées le 2026-10-11) (Cap Ferret → Arès → Audenge/Le Teich → Pilat),
// à valider sur carte. Témoin : Gujan-Mestras 44.638 / -1.068.
export function isInBassinArcachon(lat: number, lon: number): boolean {
  return lat >= 44.55 && lat <= 44.80 && lon >= -1.30 && lon <= -0.95
}

type Maree = { type: 'PM' | 'BM'; heure: string; hauteur: string; coeff: string | null }
type Jour = { date: string; marees: Maree[] }

// Les horaires viennent de /api/maree, qui lit la vignette du Shom côté serveur
// (la vignette elle-même ne s'affiche pas dans la page : cadre blanc).
export default function TideBassin() {
  const [jours, setJours] = useState<Jour[] | null>(null)
  const [echec, setEchec] = useState(false)

  useEffect(() => {
    if (!VIGNETTE_ON) return
    let vivant = true
    fetch('/api/maree')
      .then(r => r.json())
      .then(d => { if (!vivant) return; if (d?.ok) setJours(d.jours); else setEchec(true) })
      .catch(() => { if (vivant) setEchec(true) })
    return () => { vivant = false }
  }, [])

  const lien = (
    <a href={PORT_URL} target="_blank" rel="noopener noreferrer" style={{ color: '#7dd3fc', fontSize: '.85rem' }}>
      🌊 Horaires officiels du Shom — Arcachon (Jetée d&apos;Eyrac) →
    </a>
  )

  return (
    <div className="box" style={{ maxWidth: 900, margin: '0 auto 14px' }}>
      <div className="box-hdr"><h2>Marée · Bassin d&apos;Arcachon</h2></div>
      {!VIGNETTE_ON || echec ? lien : !jours ? (
        <div style={{ fontSize: '.8rem', color: '#64748b' }}>Chargement des horaires…</div>
      ) : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            {jours.map(j => (
              <div key={j.date} style={{ flex: '1 1 200px', background: 'rgba(148,163,184,.08)', borderRadius: 8, padding: '8px 12px' }}>
                <div style={{ fontSize: '.7rem', color: '#94a3b8', marginBottom: 6, letterSpacing: '.04em' }}>{j.date}</div>
                {j.marees.map(m => (
                  <div key={m.type + m.heure} style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '3px 0', fontSize: '.95rem' }}>
                    <span style={{ width: 70, color: m.type === 'PM' ? '#7dd3fc' : '#94a3b8' }}>
                      {m.type === 'PM' ? '▲ Pleine' : '▼ Basse'}
                    </span>
                    <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{m.heure}</span>
                    <span style={{ color: '#cbd5e1', fontVariantNumeric: 'tabular-nums' }}>{m.hauteur} m</span>
                    {m.coeff && <span style={{ marginLeft: 'auto', fontSize: '.75rem', color: '#94a3b8' }}>coef. {m.coeff}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>{lien}</div>
        </>
      )}
      <div style={{ fontSize: '.6rem', color: '#64748b', marginTop: 8 }}>
        Source : Shom, horaires officiels (heure légale, mis à jour chaque heure). Port de référence : Arcachon (Jetée d&apos;Eyrac) ; le fond du Bassin est en léger décalage.
      </div>
    </div>
  )
}
