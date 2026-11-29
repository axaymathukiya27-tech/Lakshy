import fs from 'fs';
import { success, error } from '../utils/response.js';

const ACCOMMODATION_PATH = new URL('../config/accommodation.json', import.meta.url);

export const getAccommodations = async (req, res, next) => {
  try {
    if (!fs.existsSync(ACCOMMODATION_PATH)) {
      return error(res, 'Accommodation data not found', 404);
    }
    const raw = fs.readFileSync(ACCOMMODATION_PATH, 'utf-8');
    const accommodations = JSON.parse(raw);
    
    // Ensure it's an array
    const dataArray = Array.isArray(accommodations) ? accommodations : [];
    
    return success(res, { accommodations: dataArray }, 'Accommodations fetched');
  } catch (err) {
    next(err);
  }
};
