# N casa de Lucy — Dominó Familiar en Vivo

Juego de dominó en tiempo real (WebSockets con Socket.IO) diseñado para celular, tablet y computadora.

## Reglas implementadas
- **4 jugadores en 2 parejas** (frente a frente: Asientos 1 y 3 vs Asientos 2 y 4).
- **28 fichas** (doble 6), **7 fichas por jugador**.
- **Primera mano:** sale quien tenga el doble 6 (`[6|6]`).
- **Manos siguientes:** el turno de salida rota a la derecha.
- **Puntaje:** al ganar una mano, el equipo ganador suma todos los puntos de las fichas restantes del equipo contrario.
- **Tranca:** gana el equipo con menos puntos en mano y suma los del contrario; en empate, **0 puntos para ambos** y la salida rota a la derecha.
- **Victoria:** primer equipo en llegar a **100 puntos**.

## Cómo ejecutarlo en desarrollo

En dos terminales dentro de `/home/ernesto/domino-familiar`:

```bash
# Terminal 1: Servidor WebSocket (puerto 3001)
npm run dev:server

# Terminal 2: App Web React (puerto 5173)
npm run dev:client
```

Luego abre `http://localhost:5173` en tu navegador, o usa la IP local que muestra Vite (por ejemplo `http://192.168.1.X:5173`) para conectarte desde celulares y tablets en tu misma red Wi-Fi.

## Pruebas y compilación

```bash
npm test
npm run build
```
