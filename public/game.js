const socket = io();

const pantallaNombre = document.getElementById('pantallaNombre');
const pantallaJuego = document.getElementById('pantallaJuego');
const pantallaFinal = document.getElementById('pantallaFinal');

const btnUnirse = document.getElementById('btnUnirse');
const inputNombre = document.getElementById('inputNombre');
const contadorPregunta = document.getElementById('contadorPregunta');
const textoPregunta = document.getElementById('textoPregunta');
const opcionesDiv = document.getElementById('opciones');
const esperando = document.getElementById('esperando');
const listaResultados = document.getElementById('listaResultados');
const btnReiniciar = document.getElementById('btnReiniciar');

btnUnirse.addEventListener('click', () => {
  const nombre = inputNombre.value.trim();
  if (!nombre) return;
  socket.emit('unirse', nombre);
  pantallaNombre.classList.add('oculto');
  pantallaJuego.classList.remove('oculto');
});

socket.on('nuevaPregunta', (data) => {
  esperando.classList.add('oculto');
  contadorPregunta.textContent = `Pregunta ${data.numero} de ${data.total}`;
  textoPregunta.textContent = data.texto;
  opcionesDiv.innerHTML = '';

  data.opciones.forEach((opcion, indice) => {
    const boton = document.createElement('button');
    boton.textContent = opcion;
    boton.addEventListener('click', () => {
      socket.emit('responder', indice);
      Array.from(opcionesDiv.children).forEach(b => b.disabled = true);
      esperando.classList.remove('oculto');
    });
    opcionesDiv.appendChild(boton);
  });
});

socket.on('finJuego', (resultados) => {
  pantallaJuego.classList.add('oculto');
  pantallaFinal.classList.remove('oculto');
  listaResultados.innerHTML = '';

  resultados.forEach(jugador => {
    const li = document.createElement('li');
    li.textContent = `${jugador.nombre}: ${jugador.aciertos}/10 ${jugador.ganador ? '🏆 ¡Las pegó todas!' : ''}`;
    if (jugador.ganador) li.classList.add('ganador');

    const detalle = document.createElement('div');
    detalle.classList.add('detalle');

    jugador.respuestas.forEach((r, i) => {
      const linea = document.createElement('p');
      if (r.correcta) {
        linea.textContent = `✅ P${i + 1}: ${r.pregunta}`;
      } else {
        linea.textContent = `❌ P${i + 1}: ${r.pregunta} — Respondiste "${r.elegida}", era "${r.respuestaCorrecta}"`;
      }
      detalle.appendChild(linea);
    });

    li.appendChild(detalle);
    listaResultados.appendChild(li);
  });
});

btnReiniciar.addEventListener('click', () => {
  socket.emit('reiniciar');
});

socket.on('reinicioConfirmado', () => {
  location.reload();
});