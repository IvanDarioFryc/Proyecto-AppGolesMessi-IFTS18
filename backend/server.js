// backend/server.js
const express = require('express');
const path = require('path');
const sql = require('mssql');
const dbConfig = require('./db'); // Importa tu configuración de conexión existente

const app = express();
const PORT = 3000;

// Middleware: recibir JSON en el body
app.use(express.json());

// Middleware: servir los archivos de la carpeta /public
// (sube un nivel desde backend hasta public)
app.use(express.static(path.join(__dirname, '../public')));

// Ruta para probar la conexión a SQL Server
app.get('/api/goles', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT TOP 100
        G.Fecha,
        G.Resultado,
        C.Desc_Competicion AS Competencia,
        O.Desc_Oponente AS Oponente,
        S.Desc_Sede AS Sede
      FROM Gol AS G
      INNER JOIN Competicion AS C ON G.Id_Competicion = C.Id_Competicion
      INNER JOIN Oponente AS O ON G.Id_Oponente = O.Id_Oponente
      INNER JOIN Sede AS S ON G.Id_Sede = S.Id_Sede
      ORDER BY G.Fecha DESC
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('❌ Error al obtener los goles:', err);
    res.status(500).send('Error al obtener los datos');
  }
});

// 🟠 Endpoint 2: distribución de goles por tipo (nuevo)
app.get('/api/goles-por-tipo', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT 
        T.Desc_Tipo_Gol AS Tipo_Gol,
        COUNT(*) AS Cantidad
      FROM Gol AS G
      INNER JOIN Tipo_Gol AS T ON G.Id_Tipo_Gol = T.Id_Tipo_Gol
      GROUP BY T.Desc_Tipo_Gol
      ORDER BY Cantidad DESC;
    `);

    res.json(result.recordset); 
  } catch (err) {
    console.error('❌ Error al obtener la distribución por tipo de gol:', err);
    res.status(500).send('Error al obtener la estadística');
  }
});

// 🟣 Endpoint 3: goles por competencia
app.get('/api/goles-por-competencia', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT 
          C.Desc_Competicion AS Competencia,
          COUNT(*) AS Cantidad
      FROM Gol AS G
      INNER JOIN Competicion AS C ON G.Id_Competicion = C.Id_Competicion
      GROUP BY C.Desc_Competicion
      ORDER BY Cantidad DESC;
    `);

    res.json(result.recordset); // Devuelve algo como [{Competencia: 'La Liga', Cantidad: 474}, ...]
  } catch (err) {
    console.error('❌ Error al obtener los goles por competencia:', err);
    res.status(500).send('Error al obtener la estadística');
  }
});

// 🟢 Endpoint 4: goles por temporada
app.get('/api/goles-por-temporada', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT 
          T.Desc_Temporada AS Temporada,
          COUNT(*) AS GolesPorTemporada
      FROM Gol AS G
      INNER JOIN Temporada AS T ON G.Id_Temporada = T.Id_Temporada
      GROUP BY T.Desc_Temporada, T.Id_Temporada
      ORDER BY T.Id_Temporada;  -- orden cronológico
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('❌ Error al obtener los goles por temporada:', err);
    res.status(500).send('Error al obtener la estadística');
  }
});

// 🔵 ENDPOINT: Goles por oponente (Top 10)
app.get('/api/goles-por-oponente', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT TOP 10
          O.Desc_Oponente AS Oponente,
          COUNT(*) AS GolesPorOponente
      FROM 
          Gol AS G
      INNER JOIN Oponente AS O ON G.Id_Oponente = O.Id_Oponente
      GROUP BY 
          O.Desc_Oponente
      ORDER BY 
          GolesPorOponente DESC;
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error al obtener goles por oponente:', err);
    res.status(500).send('Error al obtener datos de goles por oponente');
  }
});


// ==============================
// 🔹 ENDPOINT POST NUEVO GOL
// ==============================
app.post('/api/goles', async (req, res) => {
  const {
    Fecha, Resultado, Instancia, Resultado_AM, Minuto,
    Desc_Temporada, Desc_Competicion, Desc_Sede, Desc_Club, Desc_Oponente,
    Desc_Posicion, Desc_Tipo_Gol, Nombre_Asistidor
  } = req.body;

  try {
    const pool = await sql.connect(dbConfig);
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    const request = new sql.Request(transaction);

    // Función segura para obtener o insertar registro en tablas auxiliares
    async function getOrInsert(tabla, campo, valor) {
      const req = new sql.Request(transaction);
      req.input('valor', sql.VarChar, valor);

      const result = await req.query(`
        IF NOT EXISTS (SELECT 1 FROM ${tabla} WHERE ${campo} = @valor)
          INSERT INTO ${tabla} (${campo}) VALUES (@valor);
        SELECT * FROM ${tabla} WHERE ${campo} = @valor;
      `);

      const idCampo = Object.keys(result.recordset[0])[0]; // primer campo = ID
      return result.recordset[0][idCampo];
    }

    // Obtener o crear IDs
    const Id_Temporada = await getOrInsert('Temporada', 'Desc_Temporada', Desc_Temporada);
    const Id_Competicion = await getOrInsert('Competicion', 'Desc_Competicion', Desc_Competicion);
    const Id_Sede = await getOrInsert('Sede', 'Desc_Sede', Desc_Sede);
    const Id_Club = await getOrInsert('Club', 'Desc_Club', Desc_Club);
    const Id_Oponente = await getOrInsert('Oponente', 'Desc_Oponente', Desc_Oponente);
    const Id_Posicion = await getOrInsert('Posicion', 'Desc_Posicion', Desc_Posicion);
    const Id_Tipo_Gol = await getOrInsert('Tipo_Gol', 'Desc_Tipo_Gol', Desc_Tipo_Gol);
    const Id_Asistidor = await getOrInsert('Asistidor', 'Nombre_Asistidor', Nombre_Asistidor);

    // Insertar nuevo gol con parámetros para seguridad
    const insertReq = new sql.Request(transaction);
    insertReq.input('Id_Temporada', sql.Int, Id_Temporada);
    insertReq.input('Id_Competicion', sql.Int, Id_Competicion);
    insertReq.input('Instancia', sql.VarChar, Instancia);
    insertReq.input('Fecha', sql.Date, Fecha);
    insertReq.input('Id_Sede', sql.Int, Id_Sede);
    insertReq.input('Id_Club', sql.Int, Id_Club);
    insertReq.input('Id_Oponente', sql.Int, Id_Oponente);
    insertReq.input('Resultado', sql.VarChar, Resultado);
    insertReq.input('Id_Posicion', sql.Int, Id_Posicion);
    insertReq.input('Minuto', sql.VarChar, Minuto);
    insertReq.input('Resultado_AM', sql.VarChar, Resultado_AM);
    insertReq.input('Id_Tipo_Gol', sql.Int, Id_Tipo_Gol);
    insertReq.input('Id_Asistidor', sql.Int, Id_Asistidor);

    await insertReq.query(`
      INSERT INTO Gol (Id_Temporada, Id_Competicion, Instancia, Fecha, Id_Sede, Id_Club, Id_Oponente, Resultado, Id_Posicion, Minuto, Resultado_AM, Id_Tipo_Gol, Id_Asistidor)
      VALUES (@Id_Temporada, @Id_Competicion, @Instancia, @Fecha, @Id_Sede, @Id_Club, @Id_Oponente, @Resultado, @Id_Posicion, @Minuto, @Resultado_AM, @Id_Tipo_Gol, @Id_Asistidor)
    `);

    await transaction.commit();
    res.json({ success: true });

  } catch (err) {
    console.error('❌ Error al insertar gol:', err);
    res.json({ success: false, error: err.message });
  }
});

//ENDPOINTS: Toma de datos para Select del formulario "Cargar gol"

// Endpoint para obtener todas las Temporadas
app.get('/api/temporadas', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT Id_Temporada, Desc_Temporada
      FROM Temporada
      ORDER BY Desc_Temporada
    `);
    res.json(result.recordset);
  } catch(err) {
    console.error('Error al obtener temporadas:', err);
    res.status(500).send('Error al obtener temporadas');
  }
});

// Ejemplo: Obtener todas las Sedes
app.get('/api/sedes', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT Id_Sede, Desc_Sede FROM Sede ORDER BY Desc_Sede
    `);
    res.json(result.recordset);
  } catch(err) {
    console.error('Error al obtener sedes:', err);
    res.status(500).send('Error al obtener sedes');
  }
});

// Lo mismo para Club, Oponente, Posicion, Asistidor
app.get('/api/clubs', async (req, res) => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query(`SELECT Id_Club, Desc_Club FROM Club ORDER BY Desc_Club`);
  res.json(result.recordset);
});

app.get('/api/oponentes', async (req, res) => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query(`SELECT Id_Oponente, Desc_Oponente FROM Oponente ORDER BY Desc_Oponente`);
  res.json(result.recordset);
});

app.get('/api/posiciones', async (req, res) => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query(`SELECT Id_Posicion, Desc_Posicion FROM Posicion ORDER BY Desc_Posicion`);
  res.json(result.recordset);
});

app.get('/api/asistidores', async (req, res) => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query(`SELECT Id_Asistidor, Nombre_Asistidor FROM Asistidor ORDER BY Nombre_Asistidor`);
  res.json(result.recordset);
});

// Obtener todas las Competiciones
app.get('/api/competiciones', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT Id_Competicion, Desc_Competicion FROM Competicion ORDER BY Desc_Competicion
    `);
    res.json(result.recordset);
  } catch(err) {
    console.error('Error al obtener competiciones:', err);
    res.status(500).send('Error al obtener competiciones');
  }
});

// Obtener todos los Tipos de Gol
app.get('/api/tiposgol', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT Id_Tipo_Gol, Desc_Tipo_Gol FROM Tipo_Gol ORDER BY Desc_Tipo_Gol
    `);
    res.json(result.recordset);
  } catch(err) {
    console.error('Error al obtener tipos de gol:', err);
    res.status(500).send('Error al obtener tipos de gol');
  }
});

// ==============================
// 🔹 ENDPOINT POST LOGIN
// ==============================
app.post('/api/login', async (req, res) => {
  const { usuario, contrasena } = req.body;

  if (!usuario || !contrasena) {
    return res.json({ success: false, message: 'Faltan datos' });
  }

  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('usuario', sql.VarChar, usuario)
      .input('contrasena', sql.VarChar, contrasena)
      .query(`
        SELECT 1 AS Existe
        FROM Login
        WHERE Usuario = @usuario AND Contrasena = @contrasena
      `);

    if (result.recordset.length > 0) {
      res.json({ success: true });
    } else {
      res.json({ success: false });
    }

  } catch (err) {
    console.error('❌ Error al validar login:', err);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
});

// 🟢 ENDPOINT: Estadísticas rápidas
app.get('/api/estadisticas', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);

    const resultGoles = await pool.request().query(`
      SELECT COUNT(*) AS CantidadGoles FROM Gol
    `);

    const resultTemporadas = await pool.request().query(`
      SELECT COUNT(*) AS CantidadTemporadas FROM Temporada
    `);

    res.json({
      CantidadGoles: resultGoles.recordset[0].CantidadGoles,
      CantidadTemporadas: resultTemporadas.recordset[0].CantidadTemporadas
    });

  } catch (err) {
    console.error('Error al obtener estadísticas:', err);
    res.status(500).send('Error al obtener estadísticas');
  }
});

// ENDPOINTS PARA ELIMINAR GOL

// 🟢 OBTENER TODAS LAS TEMPORADAS
app.get('/api/temporadas-con-id', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT Id_Temporada, Desc_Temporada
      FROM Temporada
      ORDER BY Id_Temporada;
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error al obtener temporadas:', err);
    res.status(500).json({ error: 'Error al obtener temporadas' });
  }
});


// 🟡 OBTENER GOLES POR TEMPORADA
// Obtener Id_Gol por Id_Temporada
app.get('/api/goles-por-temporada/:id', async (req, res) => {
  const idTemporada = req.params.id;
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('id', sql.Int, idTemporada)
      .query(`
        SELECT Id_Gol
        FROM Gol
        WHERE Id_Temporada = @id
        ORDER BY Id_Gol;
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error al obtener goles por temporada:', err);
    res.status(500).json({ error: 'Error al obtener goles' });
  }
});


// 🟣 OBTENER DETALLE DE UN GOL POR ID (INCLUYE IDS Y DESCRIPCIONES)
app.get('/api/gol/:idGol', async (req, res) => {
  const { idGol } = req.params;
  try {
    const pool = await sql.connect(dbConfig);

    const query = `
      SELECT 
        G.Id_Gol, 
        G.Id_Temporada, T.Desc_Temporada,
        G.Instancia, 
        G.Fecha, 
        G.Id_Sede, S.Desc_Sede,
        G.Id_Club, L.Desc_Club, 
        G.Id_Oponente, O.Desc_Oponente, 
        G.Resultado,
        G.Id_Posicion, P.Desc_Posicion,
        G.Minuto, 
        G.Resultado_AM, 
        G.Id_Tipo_Gol, H.Desc_Tipo_Gol,
        G.Id_Asistidor, A.Nombre_Asistidor,
        G.Id_Competicion, C.Desc_Competicion
      FROM Gol AS G
      INNER JOIN Temporada   AS T ON G.Id_Temporada   = T.Id_Temporada
      INNER JOIN Sede        AS S ON G.Id_Sede        = S.Id_Sede
      INNER JOIN Club        AS L ON G.Id_Club        = L.Id_Club
      INNER JOIN Oponente    AS O ON G.Id_Oponente    = O.Id_Oponente
      INNER JOIN Posicion    AS P ON G.Id_Posicion    = P.Id_Posicion
      INNER JOIN Tipo_Gol    AS H ON G.Id_Tipo_Gol    = H.Id_Tipo_Gol
      LEFT  JOIN Asistidor   AS A ON G.Id_Asistidor   = A.Id_Asistidor   
      INNER JOIN Competicion AS C ON G.Id_Competicion = C.Id_Competicion
      WHERE G.Id_Gol = @idGol;
    `;

    const result = await pool.request()
      .input('idGol', sql.Int, idGol)
      .query(query);

    if (!result.recordset || result.recordset.length === 0) {
      return res.status(404).json({ error: 'Gol no encontrado' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error al obtener gol (detallado):', err);
    res.status(500).json({ error: 'Error al obtener gol' });
  }
});

// 🔴 ELIMINAR UN GOL POR ID
app.delete('/api/gol/:idGol', async (req, res) => {
  const { idGol } = req.params;
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('idGol', sql.Int, idGol)
      .query('DELETE FROM Gol WHERE Id_Gol = @idGol');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Gol no encontrado o ya eliminado' });
    }

    //res.json({ message: `Gol con ID ${idGol} eliminado correctamente` });
    res.json({ message: `Gol eliminado correctamente` });
  } catch (err) {
    console.error('Error al eliminar gol:', err);
    res.status(500).json({ error: 'Error al eliminar gol' });
  }
});

//ENDPOINT PARA HACER EL PUT EN BD DESPUES DE MODIFICAR UN GOL

app.put("/api/gol/:id", async (req, res) => {
  const idGol = req.params.id;
  let {
    Id_Temporada, Instancia, Fecha, Id_Sede, Id_Club, Id_Oponente,
    Resultado, Id_Posicion, Minuto, Resultado_AM, Id_Tipo_Gol,
    Id_Asistidor, Id_Competicion
  } = req.body;

  try {
    const pool = await sql.connect(dbConfig);

    // Convertir a enteros o null
    Id_Temporada   = Id_Temporada ? parseInt(Id_Temporada) : null;
    Id_Sede        = Id_Sede ? parseInt(Id_Sede) : null;
    Id_Club        = Id_Club ? parseInt(Id_Club) : null;
    Id_Oponente    = Id_Oponente ? parseInt(Id_Oponente) : null;
    Id_Posicion    = Id_Posicion ? parseInt(Id_Posicion) : null;
    Id_Tipo_Gol    = Id_Tipo_Gol ? parseInt(Id_Tipo_Gol) : null;
    Id_Asistidor   = Id_Asistidor ? parseInt(Id_Asistidor) : null; // este sí puede ser null
    Id_Competicion = Id_Competicion ? parseInt(Id_Competicion) : null;

    // Fecha como Date o null
    const fechaGol = Fecha ? new Date(Fecha) : null;

    const result = await pool.request()
      .input("Id_Temporada", sql.Int, Id_Temporada)
      .input("Instancia", sql.NVarChar, Instancia || null)
      .input("Fecha", sql.Date, fechaGol)
      .input("Id_Sede", sql.Int, Id_Sede)
      .input("Id_Club", sql.Int, Id_Club)
      .input("Id_Oponente", sql.Int, Id_Oponente)
      .input("Resultado", sql.NVarChar, Resultado || null)
      .input("Id_Posicion", sql.Int, Id_Posicion)
      .input("Minuto", sql.NVarChar, Minuto || null)
      .input("Resultado_AM", sql.NVarChar, Resultado_AM || null)
      .input("Id_Tipo_Gol", sql.Int, Id_Tipo_Gol)
      .input("Id_Asistidor", sql.Int, Id_Asistidor)
      .input("Id_Competicion", sql.Int, Id_Competicion)
      .input("Id_Gol", sql.Int, idGol)
      .query(`
        UPDATE Gol
        SET
          Id_Temporada = @Id_Temporada,
          Instancia = @Instancia,
          Fecha = @Fecha,
          Id_Sede = @Id_Sede,
          Id_Club = @Id_Club,
          Id_Oponente = @Id_Oponente,
          Resultado = @Resultado,
          Id_Posicion = @Id_Posicion,
          Minuto = @Minuto,
          Resultado_AM = @Resultado_AM,
          Id_Tipo_Gol = @Id_Tipo_Gol,
          Id_Asistidor = @Id_Asistidor,
          Id_Competicion = @Id_Competicion
        WHERE Id_Gol = @Id_Gol
      `);

    res.json({ message: "Gol modificado correctamente" });
  } catch (err) {
    console.error('❌ Error en PUT /api/gol/:id:', err);
    res.status(500).json({ error: "Error al modificar el gol", details: err.message });
  }
});


app.get('/api/gol-detalle/:idGol', async (req, res) => {
  const { idGol } = req.params;
  try {
    const pool = await sql.connect(dbConfig);

    const query = `
      SELECT 
        G.Id_Gol, 
        T.Id_Temporada, T.Desc_Temporada,
        G.Instancia, 
        G.Fecha, 
        S.Id_Sede, S.Desc_Sede,
        L.Id_Club, L.Desc_Club, 
        O.Id_Oponente, O.Desc_Oponente, 
        G.Resultado,
        P.Id_Posicion, P.Desc_Posicion,
        G.Minuto, 
        G.Resultado_AM, 
        H.Id_Tipo_Gol, H.Desc_Tipo_Gol, 
        A.Id_Asistidor, A.Nombre_Asistidor,
        C.Id_Competicion, C.Desc_Competicion
      FROM Gol AS G
      INNER JOIN Temporada   AS T ON G.Id_Temporada   = T.Id_Temporada
      INNER JOIN Sede        AS S ON G.Id_Sede        = S.Id_Sede
      INNER JOIN Club        AS L ON G.Id_Club        = L.Id_Club
      INNER JOIN Oponente    AS O ON G.Id_Oponente    = O.Id_Oponente
      INNER JOIN Posicion    AS P ON G.Id_Posicion    = P.Id_Posicion
      INNER JOIN Tipo_Gol    AS H ON G.Id_Tipo_Gol    = H.Id_Tipo_Gol
      LEFT  JOIN Asistidor   AS A ON G.Id_Asistidor   = A.Id_Asistidor   
      INNER JOIN Competicion AS C ON G.Id_Competicion = C.Id_Competicion
      WHERE G.Id_Gol = @idGol;
    `;

    const result = await pool.request()
      .input('idGol', sql.Int, idGol)
      .query(query);

    if (!result.recordset.length) return res.status(404).json({ error: 'Gol no encontrado' });

    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener gol' });
  }
});

// Iniciar el servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor web iniciado en http://localhost:${PORT}`);
});