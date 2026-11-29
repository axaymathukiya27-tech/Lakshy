import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { setApiEditionHeader } from '../services/api';
import { useAuth } from './AuthContext';

const EditionContext = createContext(null);

function storageKeyForUser(userId) {
  return userId ? `lakshya_selected_edition_${userId}` : null;
}

export function EditionProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [editions, setEditions] = useState([]);
  const [selectedEditionId, setSelectedEditionId] = useState(null);
  const [loading, setLoading] = useState(false);

  const applySelection = useCallback(
    (nextId, userId) => {
      const normalized = nextId ? String(nextId) : null;
      setSelectedEditionId(normalized);
      setApiEditionHeader(normalized);
      const key = storageKeyForUser(userId);
      if (key) {
        if (normalized) localStorage.setItem(key, normalized);
        else localStorage.removeItem(key);
      }
    },
    []
  );

  const refreshEditions = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setEditions([]);
      setSelectedEditionId(null);
      setApiEditionHeader(null);
      return;
    }

    setLoading(true);
    try {
      const res = await api.get('/editions');
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setEditions(list);

      const key = storageKeyForUser(user.id);
      const savedId = key ? localStorage.getItem(key) : null;
      const validSaved = savedId && list.some((e) => String(e._id) === String(savedId));

      if (validSaved) {
        applySelection(savedId, user.id);
      } else {
        const active = list.find((e) => e.isActiveOperational) || list[0] || null;
        applySelection(active ? active._id : null, user.id);
      }
    } catch {
      setEditions([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.id, applySelection]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setEditions([]);
      setSelectedEditionId(null);
      setApiEditionHeader(null);
      return;
    }
    refreshEditions();
  }, [isAuthenticated, user?.id, refreshEditions]);

  const selectEdition = useCallback(
    (editionId) => {
      if (!user?.id) return;
      if (!editionId) {
        applySelection(null, user.id);
        return;
      }
      const match = editions.find((e) => String(e._id) === String(editionId));
      if (match) {
        applySelection(match._id, user.id);
      }
    },
    [editions, user?.id, applySelection]
  );

  const selectedEdition = useMemo(
    () => editions.find((e) => String(e._id) === String(selectedEditionId)) || null,
    [editions, selectedEditionId]
  );

  const activeEdition = useMemo(
    () => editions.find((e) => e.isActiveOperational) || null,
    [editions]
  );

  const isHistoricalReadOnly = Boolean(
    selectedEdition && (selectedEdition.status === 'CLOSED' || selectedEdition.status === 'ARCHIVED')
  );

  const value = useMemo(
    () => ({
      editions,
      selectedEditionId,
      selectedEdition,
      activeEdition,
      isHistoricalReadOnly,
      loading,
      selectEdition,
      refreshEditions,
    }),
    [
      editions,
      selectedEditionId,
      selectedEdition,
      activeEdition,
      isHistoricalReadOnly,
      loading,
      selectEdition,
      refreshEditions,
    ]
  );

  return <EditionContext.Provider value={value}>{children}</EditionContext.Provider>;
}

export function useEdition() {
  const ctx = useContext(EditionContext);
  if (!ctx) {
    throw new Error('useEdition must be used within an EditionProvider');
  }
  return ctx;
}

