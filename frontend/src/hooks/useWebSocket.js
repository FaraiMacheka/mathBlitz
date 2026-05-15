import { useEffect, useRef, useState } from "react";
import { getResolvedWebSocketUrl } from "../lib/config";

const MAX_RECONNECT_ATTEMPTS = 4;

function backoffDelay(attempt) {
  return Math.min(8000, 500 * 2 ** attempt);
}

export function useWebSocket(roomCode, token, onMessage) {
  const socketRef = useRef(null);
  const queueRef = useRef([]);
  const reconnectTimerRef = useRef(null);
  const closedByUnmountRef = useRef(false);
  const [isConnected, setIsConnected] = useState(false);
  const [socketUrl, setSocketUrl] = useState(null);
  const [socketError, setSocketError] = useState("");
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  useEffect(() => {
    if (!roomCode) {
      setSocketUrl(null);
      setSocketError("");
      setReconnectAttempt(0);
      return undefined;
    }

    closedByUnmountRef.current = false;
    const url = getResolvedWebSocketUrl(roomCode, token);
    setSocketUrl(url);
    const socket = new WebSocket(url);
    socketRef.current = socket;
    setIsConnected(false);

    socket.onopen = () => {
      setIsConnected(true);
      setSocketError("");
      setReconnectAttempt(0);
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
      if (closedByUnmountRef.current) {
        return;
      }
      if (event.code === 1000 || event.code === 1008) {
        // Normal close or policy violation (e.g., identity mismatch from server)
        setSocketError(event.reason || (event.code === 1008 ? "Connection rejected by server." : ""));
        return;
      }
      if (reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
        setSocketError(`Connection lost. Gave up after ${MAX_RECONNECT_ATTEMPTS} reconnect attempts.`);
        return;
      }
      const delay = backoffDelay(reconnectAttempt);
      setSocketError(`Connection dropped (code ${event.code}). Reconnecting in ${Math.round(delay / 1000)}s…`);
      reconnectTimerRef.current = window.setTimeout(() => {
        setReconnectAttempt((current) => current + 1);
      }, delay);
    };

    return () => {
      closedByUnmountRef.current = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      socket.close(1000, "component unmounted");
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [onMessage, roomCode, token, reconnectAttempt]);

  function send(type, payload = {}) {
    const serialized = JSON.stringify({ type, ...payload });
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(serialized);
      return;
    }
    queueRef.current.push(serialized);
  }

  return { socketRef, send, isConnected, socketUrl, socketError, reconnectAttempt };
}
