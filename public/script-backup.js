document.getElementById('btnCargar').addEventListener('click', async () => {
  try {
    const res = await fetch('/api/goles');
    const goles = await res.json();

    const tbody = document.querySelector('#tablaGoles tbody');
    tbody.innerHTML = '';

    goles.forEach(gol => {
      const fila = document.createElement('tr');
      fila.innerHTML = `
        <td>${new Date(gol.Fecha).toLocaleDateString()}</td>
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