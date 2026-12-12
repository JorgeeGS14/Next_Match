// Función serverless (Vercel). Pide los datos a football-data.org (plan gratuito:
// LaLiga y Champions) y los devuelve simplificados. La clave vive en la variable
// de entorno FOOTBALL_DATA_KEY. La Copa del Rey no está en el plan gratuito.
const BASE = "https://api.football-data.org/v4";
const SEASON = process.env.SEASON || "2026"; // temporada 2026-27
const TEAM = 94;                              // Villarreal CF
const COMP = { PD: "LaLiga", CL: "Champions" };
const DONE = ["FINISHED", "IN_PLAY", "PAUSED", "AWARDED"];
const SKIP = ["CANCELLED", "SUSPENDED"];

async function get(path) {
  const r = await fetch(BASE + path, { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_KEY || "" } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("football-data.org " + r.status + ": " + (j.message || path));
  return j;
}
const nm = t => t.shortName || t.name;

function table(j) {
  const s = (j.standings || []).find(x => x.type === "TOTAL") || (j.standings || [])[0] || {};
  return (s.table || []).sort((a, b) => a.position - b.position)
    .map(t => [nm(t.team), t.won, t.draw, t.lost, t.points]);
}

module.exports = async (req, res) => {
  try {
    const team = await get(`/teams/${TEAM}/matches?season=${SEASON}`);
    const liga = await get(`/competitions/PD/standings?season=${SEASON}`);
    const cl = await get(`/competitions/CL/standings?season=${SEASON}`);
    const m = (team.matches || []).filter(x => COMP[x.competition.code] && !SKIP.includes(x.status))
      .map(x => {
        const done = DONE.includes(x.status);
        return [x.utcDate, COMP[x.competition.code], nm(x.homeTeam), nm(x.awayTeam),
          done ? x.score.fullTime.home : null, done ? x.score.fullTime.away : null,
          (x.status === "SCHEDULED" || x.status === "POSTPONED") ? 1 : 0];
      }).sort((a, b) => a[0].localeCompare(b[0]));
    // Caché de 15 min: 3 peticiones por actualización, muy por debajo del límite (10 por minuto)
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=900");
    res.status(200).json({ updated: new Date().toISOString(), m, liga: table(liga), cl: table(cl), copa: null });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
};
