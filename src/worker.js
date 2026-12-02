import { neon } from '@neondatabase/serverless';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/' || path === '/api/health') {
      return jsonResponse({
        status: 'ok',
        servicio: 'f1-pilotos-cloudflare-worker',
      });
    }

    const matchPiloto = path.match(/^\/api\/pilotos\/([^/]+)$/);
    if (matchPiloto && request.method === 'GET') {
      const codigo = decodeURIComponent(matchPiloto[1]).toUpperCase();

      if (!env.DATABASE_URL) {
        return jsonResponse({ error: 'Falta configurar DATABASE_URL' }, 500);
      }

      try {
        const sql = neon(env.DATABASE_URL);
        const rows = await sql`
          SELECT codigo, nombre, escuderia, foto_url, descripcion, sitio_web, instagram, twitter_x
          FROM pilotos
          WHERE UPPER(codigo) = ${codigo}
        `;

        if (rows.length === 0) {
          return jsonResponse({ error: 'Piloto no encontrado' }, 404);
        }

        return jsonResponse(rows[0]);
      } catch (err) {
        console.error('Error en Cloudflare Worker:', err);
        return jsonResponse({ error: 'Error interno del servidor' }, 500);
      }
    }

    return jsonResponse({ error: 'Ruta no encontrada' }, 404);
  },
};