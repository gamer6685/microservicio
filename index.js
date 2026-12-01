import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pg from 'pg';

const app = express();
const PORT = process.env.PORT || 3001;

// Permite peticiones desde tu app de React (en desarrollo y producción)
app.use(cors());
app.use(express.json());

// Conexión a base de datos en la nube (Neon / PostgreSQL)
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Ruta de prueba para verificar que el microservicio está vivo
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', servicio: 'f1-pilotos-microservice' });
});

// Obtener ficha de un piloto por su código (ej: /api/pilotos/VER)
app.get('/api/pilotos/:codigo', async (req, res) => {
  const codigo = req.params.codigo.toUpperCase();

  try {
    const result = await pool.query(
      `SELECT codigo, nombre, escuderia, foto_url, descripcion, sitio_web, instagram, twitter_x
       FROM pilotos
       WHERE UPPER(codigo) = $1`,
      [codigo]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Piloto no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error al consultar piloto:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.listen(PORT, () => {
  console.log(`Microservicio escuchando en http://localhost:${PORT}`);
});