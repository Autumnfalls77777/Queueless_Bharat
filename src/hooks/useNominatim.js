import { useState, useCallback, useRef } from 'react';
import debounce from 'lodash/debounce';

export function useNominatim() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Store the debounce fn in a ref to avoid recreating it
  const searchDebounced = useRef(
    debounce(async (query) => {
      if (!query || query.length < 3) {
        setResults([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=in`);
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        setResults(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 500)
  ).current;

  const search = useCallback((q) => searchDebounced(q), [searchDebounced]);

  return { results, loading, error, search, setResults };
}
