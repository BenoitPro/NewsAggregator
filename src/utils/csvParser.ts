import Papa from 'papaparse';
import { parse } from 'date-fns';
import { NewsItem } from '../types';

export const fetchAndParseCSV = async (url: string): Promise<NewsItem[]> => {
  try {
    const response = await fetch(url);
    const csvText = await response.text();
    
    const result = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    return result.data.map((row: any, index: number) => {
      let parsedDate = new Date();
      const dateStr = row['Date de publication'] || row.Date;

      try {
        if (dateStr) {
          parsedDate = parse(dateStr, 'dd/MM/yyyy', new Date());
          if (isNaN(parsedDate.getTime())) {
             parsedDate = new Date(dateStr);
          }
        }
      } catch (e) {
        console.warn('Date parsing error for', dateStr);
      }

      let category = row.categories || row.Catégorie || 'Autre';
      if (category && category.includes(',')) {
        category = category.split(',')[0].trim();
      }

      return {
        id: row.url || row.URL || `news-${index}`,
        title: row.titre || row.Titre || 'Sans titre',
        description: row.contenu || row.Description || '',
        url: row.url || row.URL || '#',
        category: category,
        dateStr: dateStr || '',
        date: parsedDate,
        source: row.Journal || row.Site || row.Source || 'Inconnu',
        imageUrl: row.Image_URL || '',
      };
    }).filter((item: NewsItem) => item.title !== 'Sans titre');
  } catch (error) {
    console.error("Error fetching CSV:", error);
    return [];
  }
};
