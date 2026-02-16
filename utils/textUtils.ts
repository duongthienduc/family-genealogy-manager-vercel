
export const formatName = (firstName: string, lastName: string, language: 'vi' | 'en'): string => {
  if (!firstName && !lastName) return '';
  
  // Vietnamese: Family Name (lastName) + Given Name (firstName)
  if (language === 'vi') {
    return `${lastName || ''} ${firstName || ''}`.trim();
  }
  
  // English/Default: Given Name (firstName) + Family Name (lastName)
  return `${firstName || ''} ${lastName || ''}`.trim();
};

/**
 * Normalizes text for search:
 * 1. Converts to lowercase
 * 2. Normalizes NFD (separates accents)
 * 3. Removes diacritics via regex
 * 4. Removes special chars
 */
export const normalizeSearchText = (str: string): string => {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd');
};
