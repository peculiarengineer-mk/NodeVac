import { useState, useEffect, useCallback } from 'react';
import type { AppSettings, VacuumSession } from '../../main/store/schemas';

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await window.electron.store.getSettings();
      setSettings(data);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    try {
      const updated = await window.electron.store.updateSettings(updates);
      setSettings(updated);
      return updated;
    } catch (error) {
      console.error('Failed to update settings:', error);
      throw error;
    }
  }, []);

  return { settings, loading, updateSettings, reload: loadSettings };
}

export function useSessions() {
  const [sessions, setSessions] = useState<VacuumSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const data = await window.electron.store.getSessions();
      setSessions(data);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const addSession = useCallback(async (session: VacuumSession) => {
    try {
      await window.electron.store.addSession(session);
      await loadSessions();
    } catch (error) {
      console.error('Failed to add session:', error);
      throw error;
    }
  }, []);

  const updateSession = useCallback(async (sessionId: string, updates: Partial<VacuumSession>) => {
    try {
      await window.electron.store.updateSession(sessionId, updates);
      await loadSessions();
    } catch (error) {
      console.error('Failed to update session:', error);
      throw error;
    }
  }, []);

  return { sessions, loading, addSession, updateSession, reload: loadSessions };
}

export function useStoreStats() {
  const [stats, setStats] = useState<{
    lastScanDate?: Date;
    totalSpaceFreed: number;
  }>({ totalSpaceFreed: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [lastScanDate, totalSpaceFreed] = await Promise.all([
        window.electron.store.getLastScanDate(),
        window.electron.store.getTotalSpaceFreed()
      ]);
      setStats({ lastScanDate, totalSpaceFreed });
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateLastScanDate = useCallback(async (date: Date) => {
    try {
      await window.electron.store.setLastScanDate(date);
      await loadStats();
    } catch (error) {
      console.error('Failed to update last scan date:', error);
      throw error;
    }
  }, []);

  return { stats, loading, updateLastScanDate, reload: loadStats };
}