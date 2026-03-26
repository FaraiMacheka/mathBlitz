import { useEffect, useRef, useState } from "react";
import { getResolvedWebSocketUrl } from "../lib/config";

export function useWebSocket(roomCode, token, onMessage) {
  const socketRef = useRef(null);
  const queueRef = useRef([]);
  const [isConnected, setIsConnected] = useState(false);
  const [socketUrl, setSocketUrl] = useState(null);
  const [socketError, setSocketError] = useState("");

  useEffect(() => {
    if (!roomCode) {
      setSocketUrl(null);
      setSocketError("");
      return undefined;
    }

    const url = getResolvedWebSocketUrl(roomCode, token);
    setSocketUrl(url);
    setSocketError("");
    const socket = new WebSocket(url);
    socketRef.current = socket;
    setIsConnected(false);

    socket.onopen = () => {
      setIsConnected(true);
      setSocketError("");
      while (queueRef.current.length > 0) {
        socket.send(queueRef.current.shift());
      }
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      onMessage?.(message);
    };

    socket.onerror = () => {
      setSocketError("WebSocket error before connection opened.");
    };

    socket.onclose = (event) => {
      setIsConnected(false);
      setSocketError(`Closed before ready. code=${event.code} reason=${event.reason || "none"}`);
    };

    return () => {
      socket.close();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [onMessage, roomCode, token]);

  function send(type, payload = {}) {
    const serialized = JSON.stringify({ type, ...payload });
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(serialized);
      return;
    }
    queueRef.current.push(serialized);
  }

  return { socketRef, send, isConnected, socketUrl, socketError };
}
