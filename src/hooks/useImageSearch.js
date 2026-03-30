import { useState, useCallback } from 'react';
import { regionSearch, textSearch, similarSearch } from '../services/api';

export function useImageSearch() {
  const [state, setState] = useState({
    loading: false,
    error: null,
    detection: null,   // AI detection result
    products: null,    // matched product list
    searchType: null,  // 'region' | 'text' | 'similar'
  });

  const reset = useCallback(() =>
    setState({ loading: false, error: null, detection: null, products: null, searchType: null }),
  []);

  const runRegionSearch = useCallback(async (imageBase64, box, categoryFilter) => {
    setState(s => ({ ...s, loading: true, error: null, detection: null, products: null, searchType: 'region' }));
    try {
      const result = await regionSearch(imageBase64, box, categoryFilter);
      setState(s => ({
        ...s,
        loading: false,
        detection: result.detection,
        products: result.products,
      }));
    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        error: err.response?.data?.error || err.message,
      }));
    }
  }, []);

  const runTextSearch = useCallback(async (query, categoryFilter) => {
    setState(s => ({ ...s, loading: true, error: null, detection: null, products: null, searchType: 'text' }));
    try {
      const result = await textSearch(query, categoryFilter);
      setState(s => ({ ...s, loading: false, products: result.products }));
    } catch (err) {
      setState(s => ({ ...s, loading: false, error: err.response?.data?.error || err.message }));
    }
  }, []);

  const runSimilarSearch = useCallback(async (productId) => {
    setState(s => ({ ...s, loading: true, error: null, searchType: 'similar' }));
    try {
      const result = await similarSearch(productId);
      setState(s => ({ ...s, loading: false, products: result.similar }));
    } catch (err) {
      setState(s => ({ ...s, loading: false, error: err.response?.data?.error || err.message }));
    }
  }, []);

  return { ...state, reset, runRegionSearch, runTextSearch, runSimilarSearch };
}
