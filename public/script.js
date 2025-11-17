// ===============================
// 🟢 BOTÓN 1: Cargar tabla de goles
// ===============================
document.getElementById('btnCargar').addEventListener('click', async () => {
  try {
    const res = await fetch('/api/goles');
    const goles = await res.json();

    const tbody = document.querySelector('#tablaGoles tbody');
    tbody.innerHTML = '';

    goles.forEach(gol => {
  // Toma solo la parte YYYY-MM-DD sin crear un objeto Date
      const fechaISO = gol.Fecha.split('T')[0]; // "2023-01-03"
      const [year, month, day] = fechaISO.split('-');
      const fechaStr = `${day}/${month}/${year}`; // → "03/01/2023"

      const fila = document.createElement('tr');
      fila.innerHTML = `
        <td>${fechaStr}</td>
        <td>${gol.Oponente}</td>
        <td>${gol.Competencia}</td>
        <td>${gol.Resultado}</td>
        <td>${gol.Sede}</td>
      `;
      tbody.appendChild(fila);
    });
  } catch (error) {
    console.error('Error al cargar goles:', error);
  }
});


// ===============================
// 🟠 BOTÓN 2: Mostrar gráfico de torta (goles por tipo)
// ===============================
document.getElementById('btnGraficoTipo').addEventListener('click', async () => {
  try {
    const res = await fetch('/api/goles-por-tipo');
    const datos = await res.json();

    // Obtener etiquetas (tipos de gol) y valores (cantidad)
    const etiquetas = datos.map(item => item.Tipo_Gol);
    const valores = datos.map(item => item.Cantidad);

    // Referencia al canvas
    const ctx = document.getElementById('graficoTipoGol').getContext('2d');

    // Si ya existe un gráfico previo, destruirlo para evitar duplicados
    if (window.graficoTipoGol instanceof Chart) {
    window.graficoTipoGol.destroy();
    }

    // Crear gráfico de torta con Chart.js
    window.graficoTipoGol = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: etiquetas,
        datasets: [{
          label: 'Cantidad de goles',
          data: valores,
          backgroundColor: [
            '#4CAF50',
            '#2196F3',
            '#FF9800',
            '#E91E63',
            '#9C27B0',
            '#00BCD4',
            '#FFC107'
          ],
          borderWidth: 1,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom'
          },
          title: {
            display: true,
            text: 'Distribución de goles por tipo'
          }
        }
      }
    });

  } catch (error) {
    console.error('Error al generar gráfico:', error);
  }
});

// 🟣 BOTÓN 3: Mostrar gráfico de goles por competencia
// ===============================
document.getElementById('btnGraficoCompetencia').addEventListener('click', async () => {
  try {
    const res = await fetch('/api/goles-por-competencia');
    const datos = await res.json();

    console.log(datos);

    // Obtener etiquetas (competencias) y valores (cantidad)
    const etiquetas = datos.map(item => item.Competencia);
    const valores = datos.map(item => item.Cantidad);

    // Referencia al canvas
    const ctx = document.getElementById('graficoCompetencia').getContext('2d');

    // Si ya existe un gráfico previo, destruirlo
    if (window.graficoCompetencia instanceof Chart) {
      window.graficoCompetencia.destroy();
    }

    // Crear gráfico polar (diferente al de torta)
    window.graficoCompetencia = new Chart(ctx, {
      type: 'polarArea',
      data: {
        labels: etiquetas,
        datasets: [{
          label: 'Goles por competencia',
          data: valores,
          backgroundColor: [
            '#007bffbb',
            '#00c6ffbb',
            '#ff9800bb',
            '#e91e63bb',
            '#4caf50bb',
            '#9c27b0bb',
            '#ffc107bb'
          ],
          borderColor: '#fff',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        scales: {
          r: {
            ticks: { color: '#fff' },
            grid: { color: 'rgba(255,255,255,0.2)' }
          }
        },
        plugins: {
          legend: { position: 'bottom' },
          title: {
            display: true,
            text: 'Distribución de goles por competencia'
          }
        }
      }
    });
  } catch (error) {
    console.error('Error al generar gráfico de competencia:', error);
  }
});

// 🔵 BOTÓN 4: Mostrar gráfico de goles por temporada
// ===============================
document.getElementById('btnGraficoTemporada').addEventListener('click', async () => {
  try {
    const res = await fetch('/api/goles-por-temporada');
    const datos = await res.json();

    // Obtener etiquetas (temporadas) y valores (cantidad de goles)
    const etiquetas = datos.map(item => item.Temporada);
    const valores = datos.map(item => item.GolesPorTemporada);

    // 🟡 Asignar colores según la etapa (Barça o PSG)
    const colores = etiquetas.map(temp => {
      // Normalizamos el texto para comparar (por si vienen "2019/20" o "20/21")
      const anio = temp.slice(-5); // e.g. "20/21"
      if (anio <= '20/21') {
        // Etapa Barcelona
        return 'rgba(139, 0, 0, 0.8)'; // granate
      } else {
        // Etapa PSG
        return 'rgba(0, 102, 204, 0.8)'; // azul PSG
      }
    });

    // Referencia al canvas
    const ctx = document.getElementById('graficoTemporada').getContext('2d');

    // Si ya existe un gráfico previo, destruirlo
    if (window.graficoTemporada instanceof Chart) {
      window.graficoTemporada.destroy();
    }

    // Crear gráfico de barras con colores dinámicos
    window.graficoTemporada = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: etiquetas,
        datasets: [{
          label: 'Goles por temporada',
          data: valores,
          backgroundColor: colores,
          borderColor: colores.map(c => c.replace('0.8', '1')),
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: 'Evolución de goles por temporada'
          }
        },
        scales: {
          x: {
            title: { display: true, text: 'Temporada' },
            ticks: { autoSkip: false, maxRotation: 45, minRotation: 45 }
          },
          y: {
            title: { display: true, text: 'Cantidad de goles' },
            beginAtZero: true
          }
        }
      }
    });
  } catch (error) {
    console.error('Error al generar gráfico de temporada:', error);
  }
});

// 🔵 BOTÓN 5: Mostrar gráfico de goles por oponente
// ===============================
document.getElementById('btnGraficoOponente').addEventListener('click', async () => {
  try {
    const res = await fetch('/api/goles-por-oponente');
    const datos = await res.json();

    // Obtener etiquetas (rivales) y valores (goles)
    const etiquetas = datos.map(item => item.Oponente);
    const valores = datos.map(item => item.GolesPorOponente);

    const ctx = document.getElementById('graficoOponente').getContext('2d');

    // Si ya existe un gráfico previo, destruirlo
    if (window.graficoOponente instanceof Chart) {
      window.graficoOponente.destroy();
    }

    // Crear gráfico de barras horizontales
    window.graficoOponente = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: etiquetas,
        datasets: [{
          label: 'Goles por Oponente',
          data: valores,
          backgroundColor: [
            '#ff6b6b', '#feca57', '#1dd1a1', '#5f27cd', '#48dbfb',
            '#ff9ff3', '#ff7f50', '#10ac84', '#341f97', '#576574'
          ],
          borderWidth: 1
        }]
      },
      options: {
        indexAxis: 'y', // ← hace las barras horizontales
        responsive: true,
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: 'Top 10 Oponentes con más goles de Messi'
          }
        },
        scales: {
          x: {
            title: { display: true, text: 'Cantidad de goles' },
            beginAtZero: true
          },
          y: {
            title: { display: true, text: 'Oponente' },
            ticks: { autoSkip: false }
          }
        },
        animation: {
          duration: 1200,
          easing: 'easeOutBack'
        }
      }
    });
  } catch (error) {
    console.error('Error al generar gráfico de oponentes:', error);
  }
});


// ===============================
// 🟢 LOGIN MODAL PARA NUEVO Y ELIMINAR GOL
// ===============================

// ===============================
// 🟢 LOGIN MODAL PARA NUEVO, ELIMINAR Y MODIFICAR GOL
// ===============================

const loginModal = document.getElementById('loginModal');
const btnLoginEnviar = document.getElementById('btnLoginEnviar');
const loginError = document.getElementById('loginError');
let paginaDestino = ''; // guardará a qué página redirigir tras login

// Botones principales
document.getElementById('btnNuevoGol').addEventListener('click', () => {
  paginaDestino = 'nuevo-gol.html';
  loginModal.style.display = 'flex';
});

document.getElementById('btnEliminarGol').addEventListener('click', () => {
  paginaDestino = 'eliminar-gol.html';
  loginModal.style.display = 'flex';
});

document.getElementById('btnModificarGol').addEventListener('click', () => {
  paginaDestino = 'modificar-gol.html';
  loginModal.style.display = 'flex';
});

// Función para validar login
btnLoginEnviar.addEventListener('click', async () => {
  const usuario = document.getElementById('usuario').value.trim();
  const contrasena = document.getElementById('contrasena').value.trim();

  if (!usuario || !contrasena) {
    loginError.textContent = 'Debe completar ambos campos';
    loginError.style.display = 'block';
    return;
  }

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, contrasena })
    });

    const data = await res.json();

    if (data.success) {
      // Login correcto → redirigir a la página correspondiente
      window.location.href = paginaDestino;
    } else {
      loginError.textContent = 'Usuario o contraseña incorrectos';
      loginError.style.display = 'block';
    }
  } catch (err) {
    console.error('Error al validar login:', err);
    loginError.textContent = 'Error del servidor. Intente más tarde.';
    loginError.style.display = 'block';
  }
});

// Cerrar modal si se hace click fuera del contenido
window.addEventListener('click', (e) => {
  if (e.target == loginModal) {
    loginModal.style.display = 'none';
    loginError.style.display = 'none';
    document.getElementById('usuario').value = '';
    document.getElementById('contrasena').value = '';
  }
});




// ===============================
// 🟢 Cargar estadísticas rápidas
// ===============================
async function cargarEstadisticas() {
  try {
    const res = await fetch('/api/estadisticas');
    const data = await res.json();

    document.querySelector('#totalGoles .stat-number').textContent = data.CantidadGoles;
    document.querySelector('#totalTemporadas .stat-number').textContent = data.CantidadTemporadas;

  } catch (err) {
    console.error('Error al cargar estadísticas:', err);
  }
}

// Llamar al cargar la página
window.addEventListener('load', () => {
  cargarEstadisticas();

  // 🔄 Actualizar cada 10 segundos
  setInterval(cargarEstadisticas, 10000); // 10000 ms = 10 segundos
});