const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const preguntas = [
  { texto: '¿Cuál es la capital de Costa Rica?', opciones: ['San José', 'Cartago', 'Alajuela', 'Heredia'], correcta: 0 },
  { texto: '¿Cuál es el planeta más grande del sistema solar?', opciones: ['Tierra', 'Saturno', 'Júpiter', 'Marte'], correcta: 2 },
  { texto: '¿En qué año llegó Colón a América?', opciones: ['1392', '1492', '1592', '1442'], correcta: 1 },
  { texto: '¿Cuál es el océano más grande del mundo?', opciones: ['Atlántico', 'Índico', 'Ártico', 'Pacífico'], correcta: 3 },
  { texto: '¿Quién pintó la Mona Lisa?', opciones: ['Picasso', 'Da Vinci', 'Van Gogh', 'Miguel Ángel'], correcta: 1 },
  { texto: '¿Cuántos huesos tiene el cuerpo humano adulto?', opciones: ['206', '180', '300', '250'], correcta: 0 },
  { texto: '¿Cuál es el río más largo del mundo?', opciones: ['Nilo', 'Amazonas', 'Mississippi', 'Yangtsé'], correcta: 1 },
  { texto: '¿En qué país se originaron los Juegos Olímpicos?', opciones: ['Italia', 'Egipto', 'Grecia', 'China'], correcta: 2 },
  { texto: '¿Cuál es el metal más abundante en la corteza terrestre?', opciones: ['Hierro', 'Aluminio', 'Cobre', 'Oro'], correcta: 1 },
  { texto: '¿Cuántos países conforman Centroamérica?', opciones: ['5', '6', '7', '8'], correcta: 2 }
];

let jugadores = {};
let preguntaActual = 0;
let juegoTerminado = false;

function resetearJuego() {
  jugadores = {};
  preguntaActual = 0;
  juegoTerminado = false;
}

function enviarPregunta() {
  io.emit('nuevaPregunta', {
    numero: preguntaActual + 1,
    total: preguntas.length,
    texto: preguntas[preguntaActual].texto,
    opciones: preguntas[preguntaActual].opciones
  });
}

function todosRespondieron() {
  const ids = Object.keys(jugadores);
  if (ids.length === 0) return false;
  return ids.every(id => jugadores[id].respondioActual);
}

io.on('connection', (socket) => {
  jugadores[socket.id] = { nombre: 'Jugador' + socket.id.slice(0, 4), aciertos: 0, respondioActual: false, respuestas: [] };

  socket.emit('estadoInicial', { jugadores: Object.keys(jugadores).length });

  socket.on('unirse', (nombre) => {
    jugadores[socket.id].nombre = nombre || jugadores[socket.id].nombre;
    if (preguntaActual === 0 && !juegoTerminado) enviarPregunta();
  });

  socket.on('responder', (indiceOpcion) => {
    const jugador = jugadores[socket.id];
    if (!jugador || jugador.respondioActual || juegoTerminado) return;

    jugador.respondioActual = true;
    const pregunta = preguntas[preguntaActual];
    const fueCorrecta = indiceOpcion === pregunta.correcta;
    if (fueCorrecta) {
      jugador.aciertos += 1;
    }
    jugador.respuestas.push({
      pregunta: pregunta.texto,
      correcta: fueCorrecta,
      elegida: pregunta.opciones[indiceOpcion],
      respuestaCorrecta: pregunta.opciones[pregunta.correcta]
    });

    if (todosRespondieron()) {
      preguntaActual += 1;
      Object.values(jugadores).forEach(j => j.respondioActual = false);

      if (preguntaActual < preguntas.length) {
        setTimeout(enviarPregunta, 1000);
      } else {
        juegoTerminado = true;
        const resultados = Object.values(jugadores).map(j => ({
          nombre: j.nombre,
          aciertos: j.aciertos,
          ganador: j.aciertos === preguntas.length,
          respuestas: j.respuestas
        }));
        setTimeout(() => io.emit('finJuego', resultados), 1000);
      }
    }
  });

  socket.on('reiniciar', () => {
    resetearJuego();
    Object.keys(jugadores).forEach(id => {});
    io.emit('reinicioConfirmado');
  });

  socket.on('disconnect', () => {
    delete jugadores[socket.id];
  });
});

server.listen(3000, () => console.log('Servidor corriendo en puerto 3000'));