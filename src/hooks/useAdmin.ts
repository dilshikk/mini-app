import { isAdminCatalog } from '@/lib/admin-types';

import { useRemote } from './useRemote';

const NO_PARAMS = {};

/** Блюда меню с правками, категории и свои блюда из админки. */
export const useAdminProducts = () => useRemote('/api/admin/products', NO_PARAMS, isAdminCatalog);
