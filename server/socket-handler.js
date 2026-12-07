/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const { Server } = require("socket.io");

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: true,
      methods: ["GET", "POST"],
      credentials: false,
    },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      if (!origin) return callback(null, true);
      try {
        const expectedOrigin = process.env.APP_ORIGIN
          ? new URL(process.env.APP_ORIGIN).origin
          : `http://${request.headers.host}`;
        callback(null, new URL(origin).origin === expectedOrigin);
      } catch {
        callback(null, false);
      }
    },
    transports: ["websocket", "polling"],
    pingInterval: 25000,
    pingTimeout: 60000,
  });

  io.on("connection", (socket) => {
    console.log(`  [SOCKET] Connected: ${socket.id.substring(0, 8)}...`);

    socket.on("join_room", (roomId) => {
      socket.join(`room_${roomId}`);
      const size = io.sockets.adapter.rooms.get(`room_${roomId}`)?.size || 0;
      console.log(
        `  [SOCKET] ${socket.id.substring(0, 8)}... joined room_${roomId} (${size} clients)`,
      );
    });

    socket.on("leave_room", (roomId) => {
      socket.leave(`room_${roomId}`);
    });

    socket.on("disconnect", () => {
      console.log(`  [SOCKET] Disconnected: ${socket.id.substring(0, 8)}...`);
    });
  });

  return io;
}

function getIo() {
  return io;
}

function broadcastToRoom(roomId, event, data) {
  if (io) io.to(`room_${roomId}`).emit(event, data);
}

module.exports = { initSocket, getIo, broadcastToRoom };
