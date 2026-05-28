import { useState, useEffect, useRef, useCallback } from 'react';
import { config } from '@/config';
import { mlService } from '@/services/queueService';

export function useQueueWebSocket(officeId, officeType = 'government') {
  const [queueData, setQueueData] = useState(null);
  const [socketStatus, setSocketStatus] = useState('disconnected'); // 'connecting' | 'connected' | 'disconnected' | 'degraded'
  const [isDegraded, setIsDegraded] = useState(false);

  const socketRef = useRef(null);
  const reconnectDelayRef = useRef(1500);
  const reconnectTimeoutRef = useRef(null);
  const pollingIntervalRef = useRef(null);
  const lastUpdateRef = useRef(null);

  // ── HTTP Fallback Polling ──────────────────────────────────────────────────
  const fetchFallbackData = useCallback(async () => {
    if (!officeId) return;
    try {
      const data = await mlService.getQueueSnapshot(officeId, officeType);
      setQueueData(data);
      lastUpdateRef.current = Date.now();
    } catch (err) {
      console.warn('Fallback HTTP snapshot retrieval failed:', err);
    }
  }, [officeId, officeType]);

  const startPolling = useCallback(() => {
    if (pollingIntervalRef.current) return;
    console.log(`🔌 Fallback HTTP polling active for office ${officeId}`);
    fetchFallbackData();
    pollingIntervalRef.current = setInterval(fetchFallbackData, 10000); // 10s fallback
  }, [fetchFallbackData, officeId]);

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
      console.log(`🔌 Fallback HTTP polling deactivated for office ${officeId}`);
    }
  }, [officeId]);

  // ── Connection Logic ───────────────────────────────────────────────────────
  const connect = useCallback(() => {
    if (config.useMockData || !officeId) {
      // Mock data mode: simulate WebSocket messages using polling
      setSocketStatus('connected');
      setIsDegraded(false);
      startPolling();
      return;
    }

    if (socketRef.current) {
      socketRef.current.close();
    }

    const wsUrl = config.apiUrl.replace(/^http/, 'ws') + `/ws/queue/${officeId}`;
    console.log(`📡 Connecting to queue WebSocket: ${wsUrl}`);
    setSocketStatus('connecting');

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log(`🟢 WebSocket connected for office ${officeId}`);
      setSocketStatus('connected');
      setIsDegraded(false);
      reconnectDelayRef.current = 1500; // Reset reconnect delay
      stopPolling(); // Stop polling when socket is active
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setQueueData(data);
        lastUpdateRef.current = Date.now();
      } catch (err) {
        console.warn('Malformed WebSocket message payload received:', err);
      }
    };

    ws.onclose = (event) => {
      console.warn(`🟡 WebSocket connection closed for office ${officeId}. Code: ${event.code}`);
      setSocketStatus('disconnected');
      setIsDegraded(true);
      startPolling(); // Fallback to polling

      // Schedule reconnection using exponential backoff
      const delay = reconnectDelayRef.current;
      reconnectDelayRef.current = Math.min(delay * 2, 15000); // Max 15 seconds
      console.log(`⏳ Reconnecting WebSocket in ${delay}ms...`);
      
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, delay);
    };

    ws.onerror = (err) => {
      console.error('🔴 WebSocket client connection error:', err);
      setSocketStatus('degraded');
      setIsDegraded(true);
      ws.close(); // Triggers onclose reconnect logic
    };
  }, [officeId, officeType, startPolling, stopPolling]);

  // ── Watchdog for Stale Data ────────────────────────────────────────────────
  useEffect(() => {
    const watchdogInterval = setInterval(() => {
      if (socketStatus === 'connected' && lastUpdateRef.current) {
        const secondsSinceUpdate = (Date.now() - lastUpdateRef.current) / 1000;
        // If connected but no message for over 45s, declare data stale/degraded and trigger poll
        if (secondsSinceUpdate > 45) {
          console.warn('⚠️ Stale data watchdog triggered: no messages for 45s. Transitioning to degraded mode.');
          setIsDegraded(true);
          startPolling();
        }
      }
    }, 15000);

    return () => clearInterval(watchdogInterval);
  }, [socketStatus, startPolling]);

  // ── Life-cycle hook ────────────────────────────────────────────────────────
  useEffect(() => {
    connect();

    return () => {
      if (socketRef.current) {
        socketRef.current.onclose = null; // Prevent triggers during cleanup
        socketRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      stopPolling();
    };
  }, [connect, stopPolling]);

  return {
    queueData,
    socketStatus,
    isDegraded,
    triggerManualRefresh: fetchFallbackData
  };
}
