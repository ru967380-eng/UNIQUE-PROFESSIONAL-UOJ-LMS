import { io } from "socket.io-client";

// Created lazily so we don't open a socket connection until a live class page needs it
let socket = null;

export const getSocket = () => {
  if (!socket) {
    // Passing undefined makes socket.io-client connect to the page's own
    // origin — correct once client+server are one deployed service.
    // Local dev overrides this via VITE_SOCKET_URL in client/.env.
    socket = io(import.meta.env.VITE_SOCKET_URL || undefined, { autoConnect: false });
  }
  return socket;
};
