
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
 * 1. Trims whitespace
 * 2. Converts to lowercase
 * 3. Normalizes NFD (separates accents)
 * 4. Removes diacritics via regex
 * 5. Handles special Vietnamese characters like đ
 */
export const normalizeSearchText = (str: string): string => {
  if (!str) return '';
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
};
