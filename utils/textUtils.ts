
export const formatName = (firstName: string, lastName: string, language: 'vi' | 'en'): string => {
  if (!firstName && !lastName) return '';
  
  // Vietnamese: Family Name (lastName) + Given Name (firstName)
  if (language === 'vi') {
    return `${lastName || ''} ${firstName || ''}`.trim();
  }
  
  // English/Default: Given Name (firstName) + Family Name (lastName)
  return `${firstName || ''} ${lastName || ''}`.trim();
};
