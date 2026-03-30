import axios from 'axios';

const http = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'https://localhost:59755',
  headers: { 'Content-Type': 'application/json' },
});

/** GET /api/categories */
export const getCategories = async () => {
  const { data } = await http.get('/api/categories');
  return data; // CategorySummary[]
};

/** GET /api/products */
export const getProducts = async (category = null, page = 1, pageSize = 12) => {
  const { data } = await http.get('/api/products', {
    params: { category, page, pageSize },
  });
  return data; // CatalogResponse
};

/**
 * POST /api/search/region
 * @param {string} imageBase64  - full data-URI (e.g. "data:image/jpeg;base64,...")
 * @param {{ x, y, width, height }} box - percentages 0-100
 * @param {string|null} categoryFilter
 */
export const regionSearch = async (imageBase64, box, categoryFilter = null) => {
  const { data } = await http.post('/api/search/region', {
    imageBase64,
    boundingBox: box,
    categoryFilter,
    maxResults: 12,
  });
  return data; // RegionSearchResponse
};

/**
 * POST /api/search/similar
 */
export const similarSearch = async (productId, maxResults = 8) => {
  const { data } = await http.post('/api/search/similar', { productId, maxResults });
  return data; // SimilarProductsResponse
};

/**
 * POST /api/search/text
 */
export const textSearch = async (query, categoryFilter = null) => {
  const { data } = await http.post('/api/search/text', {
    query,
    categoryFilter,
    maxResults: 12,
  });
  return data; // TextSearchResponse
};
