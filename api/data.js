// Función serverless (Vercel). Pide los datos a API-Football y los devuelve ya
// simplificados. La clave vive en la variable de entorno API_FOOTBALL_KEY.
const BASE = "https://v3.football.api-sports.io";
const SEASON = process.env.SEASON || "2026"; // temporada 2026-27
const TEAM = 533;                             // Villarreal CF
const COMP = { 140: "LaLiga", 2: "Champions", 143: "Copa del Rey" };
const DONE = ["FT", "AET", "PEN", "1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"];
const SKIP = ["CANC", "ABD", "AWD", "WO"];

async function get(path) {
  const r = await fetch(BASE + path, { headers: { "x-apisports-key": process.env.API_FOOTBALL_KEY || "" } });
  if (!r.ok) throw new Error("API-Football " + r.status + " en " + path);
  const j = await r.json();
  const e = j.errors;
  if (e && !Array.isArray(e) && Object.keys(e).length) throw new Error(JSON.stringify(e));
  return j.response || [];
}

function fixture(f, withRound) {
  const st = f.fixture.status.short;
  if (SKIP.includes(st)) return null;
  const done = DONE.includes(st);
  const row = [
    f.fixture.date, COMP[f.league.id] || f.league.name,
    f.teams.home.name, f.teams.away.name,
    done ? f.goals.home : null, done ? f.goals.away : null,
    (st === "TBD" || st === "PST") ? 1 : 0
  ];
  if (withRound) row.push(f.league.round || "");
  return row;
}

function table(resp) {
  const rows = (resp[0] && resp[0].league && resp[0].league.standings && resp[0].league.standings[0]) || [];
  return rows.sort((a, b) => a.rank - b.rank)
    .map(t => [t.team.name, t.all.win, t.all.draw, t.all.lose, t.points]);
}

module.exports = async (req, res) => {
  try {
    const [team, liga, cl, copa] = await Promise.all([
      get(`/fixtures?team=${TEAM}&season=${SEASON}`),
      get(`/standings?league=140&season=${SEASON}`),
      get(`/standings?league=2&season=${SEASON}`),
      get(`/fixtures?league=143&season=${SEASON}`)
    ]);
    const m = team.filter(f => COMP[f.league.id]).map(f => fixture(f, false)).filter(Boolean)
      .sort((a, b) => a[0].localeCompare(b[0]));
    const c = copa.map(f => fixture(f, true)).filter(Boolean).sort((a, b) => a[0].localeCompare(b[0]));
    // Caché de 2 h: como mucho 12 actualizaciones x 4 peticiones = 48 al día
    res.setHeader("Cache-Control", "s-maxage=7200, stale-while-revalidate=3600");
    res.status(200).json({ updated: new Date().toISOString(), m, liga: table(liga), cl: table(cl), copa: c });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
};
