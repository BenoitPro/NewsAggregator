/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Newspaper, Search, Sun, Moon, Bookmark, Clock, Globe, ArrowRight, X, ExternalLink, Filter } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { fetchAndParseCSV } from './utils/csvParser';
import { NewsItem } from './types';

const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ-nBSIJ0n43PQ4k9eGlq7LztLjn83nhm_7RMrfncBNxPAHf24yAYzCYyLW1YKLh-j4jd6kH3Hux4MO/pub?gid=0&single=true&output=csv';

const CATEGORY_COLORS: Record<string, string> = {
  'IA': 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400 border-purple-500/20',
  'Cloud': 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border-blue-500/20',
  'Blockchain': 'bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400 border-orange-500/20',
  'Paiements': 'bg-green-500/10 text-green-600 dark:bg-green-500/20 dark:text-green-400 border-green-500/20',
  'Régulation': 'bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400 border-red-500/20',
  'Autre': 'bg-zinc-500/10 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-400 border-zinc-500/20',
};

const getCategoryColor = (category: string) => {
  return CATEGORY_COLORS[category] || CATEGORY_COLORS['Autre'];
};

const formatRelativeDate = (date: Date) => {
  try {
    return formatDistanceToNow(date, { addSuffix: true, locale: fr });
  } catch (e) {
    return 'Date inconnue';
  }
};

export default function App() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDark, setIsDark] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tout');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  useEffect(() => {
    const loadNews = async () => {
      setLoading(true);
      const data = await fetchAndParseCSV(CSV_URL);
      setNews(data);
      setLoading(false);
    };
    loadNews();

    const savedBookmarks = localStorage.getItem('zerocode_bookmarks');
    if (savedBookmarks) {
      setBookmarks(JSON.parse(savedBookmarks));
    }

    const savedTheme = localStorage.getItem('zerocode_theme');
    if (savedTheme === 'light') {
      setIsDark(false);
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('zerocode_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('zerocode_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('zerocode_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  const toggleBookmark = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setBookmarks(prev => 
      prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]
    );
  };

  const categories = ['Tout', ...Array.from(new Set(news.map(n => n.category))).filter(Boolean)];

  const filteredAndSortedNews = useMemo(() => {
    let result = [...news];

    if (selectedCategory !== 'Tout') {
      result = result.filter(n => n.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(n => 
        n.title.toLowerCase().includes(query) || 
        n.description.toLowerCase().includes(query)
      );
    }

    result.sort((a, b) => {
      const timeA = a.date.getTime();
      const timeB = b.date.getTime();
      return sortBy === 'newest' ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [news, selectedCategory, searchQuery, sortBy]);

  const featured = filteredAndSortedNews.length > 0 ? filteredAndSortedNews[0] : null;
  const gridNews = filteredAndSortedNews.slice(1);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-200">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-white/10 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => {setSearchQuery(''); setSelectedCategory('Tout');}}>
            <div className="bg-emerald-500 p-1.5 rounded-lg">
              <Newspaper className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight hidden sm:block">ZeroCode News</span>
          </div>
          
          <div className="flex-1 max-w-xl mx-4">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une news..." 
                className="w-full bg-zinc-100 dark:bg-zinc-900 border border-transparent dark:border-zinc-800 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all placeholder:text-zinc-500"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <button 
            onClick={() => setIsDark(!isDark)} 
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition-colors"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Filters & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex overflow-x-auto pb-2 sm:pb-0 gap-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                  selectedCategory === cat 
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white shadow-sm' 
                    : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800 dark:hover:bg-zinc-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Filter className="w-4 h-4 text-zinc-400" />
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
              className="bg-transparent text-sm font-medium text-zinc-600 dark:text-zinc-300 focus:outline-none cursor-pointer appearance-none pr-4"
            >
              <option value="newest">Plus récents</option>
              <option value="oldest">Plus anciens</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
            <p className="text-zinc-500 dark:text-zinc-400">Chargement des actualités...</p>
          </div>
        ) : filteredAndSortedNews.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <Newspaper className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-2">Aucune actualité trouvée</h3>
            <p className="text-zinc-500 dark:text-zinc-400">Essayez de modifier vos filtres ou votre recherche.</p>
            <button 
              onClick={() => {setSearchQuery(''); setSelectedCategory('Tout');}}
              className="mt-4 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors text-sm font-medium"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <>
            {/* Hero Section */}
            {featured && (
              <div 
                className="relative rounded-2xl overflow-hidden group cursor-pointer mb-10 border border-zinc-200 dark:border-white/5 shadow-sm hover:shadow-xl transition-all duration-300" 
                onClick={() => setSelectedNews(featured)}
              >
                <div className="aspect-[16/9] md:aspect-[21/9] w-full bg-zinc-200 dark:bg-zinc-800 relative">
                  {featured.imageUrl ? (
                    <img src={featured.imageUrl} alt={featured.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-emerald-500/20 to-purple-500/20" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                </div>
                
                <button 
                  onClick={(e) => toggleBookmark(featured.id, e)}
                  className="absolute top-4 right-4 p-2.5 rounded-full bg-black/20 hover:bg-black/40 backdrop-blur-md text-white transition-colors z-10"
                >
                  <Bookmark className={`w-5 h-5 ${bookmarks.includes(featured.id) ? 'fill-emerald-500 text-emerald-500' : ''}`} />
                </button>

                <div className="absolute bottom-0 left-0 p-6 md:p-10 w-full md:w-3/4">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border mb-4 ${getCategoryColor(featured.category)}`}>
                    {featured.category}
                  </span>
                  <h2 className="text-2xl md:text-4xl lg:text-5xl font-bold text-white mb-3 leading-tight group-hover:underline decoration-emerald-500 decoration-2 underline-offset-4">
                    {featured.title}
                  </h2>
                  <p className="text-zinc-300 text-sm md:text-base line-clamp-2 mb-5 max-w-2xl">
                    {featured.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs md:text-sm text-zinc-400 font-medium">
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {formatRelativeDate(featured.date)}</span>
                    <span className="flex items-center gap-1.5"><Globe className="w-4 h-4" /> {featured.source}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Grid Section */}
            {gridNews.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridNews.map(news => (
                  <div 
                    key={news.id}
                    className="group flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-200 dark:border-white/5 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 hover:-translate-y-1 cursor-pointer" 
                    onClick={() => setSelectedNews(news)}
                  >
                    <div className="aspect-[16/9] w-full bg-zinc-100 dark:bg-zinc-800 relative overflow-hidden">
                      {news.imageUrl ? (
                        <img src={news.imageUrl} alt={news.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-800 dark:to-zinc-700" />
                      )}
                      <div className="absolute top-3 left-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-md ${getCategoryColor(news.category)}`}>
                          {news.category}
                        </span>
                      </div>
                      <button 
                        onClick={(e) => toggleBookmark(news.id, e)}
                        className="absolute top-3 right-3 p-2 rounded-full bg-black/20 hover:bg-black/40 backdrop-blur-md text-white transition-colors opacity-0 group-hover:opacity-100 sm:opacity-100"
                      >
                        <Bookmark className={`w-4 h-4 ${bookmarks.includes(news.id) ? 'fill-emerald-500 text-emerald-500' : ''}`} />
                      </button>
                    </div>
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-3 font-medium">
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {formatRelativeDate(news.date)}</span>
                        <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> {news.source}</span>
                      </div>
                      <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                        {news.title}
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3 mb-4 flex-1">
                        {news.description}
                      </p>
                      <div className="mt-auto pt-4 border-t border-zinc-100 dark:border-white/5 flex items-center justify-between">
                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 group-hover:gap-2 transition-all">
                          Lire l'article <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-white/10 mt-12 py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-emerald-500 p-1.5 rounded-lg">
                  <Newspaper className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold tracking-tight">ZeroCode News</span>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 text-sm max-w-sm">
                Votre source quotidienne d'actualités tech, IA, cloud et plus. Agrégé depuis les meilleures sources.
              </p>
            </div>
            <div className="md:justify-self-end w-full max-w-md">
              <h4 className="font-bold mb-3 text-zinc-900 dark:text-white">Abonnez-vous à la newsletter</h4>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); alert('Inscription réussie !'); }}>
                <input 
                  type="email" 
                  placeholder="votre@email.com" 
                  required
                  className="flex-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
                <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  S'inscrire
                </button>
              </form>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
            <p>© 2026 ZeroCode News. Tous droits réservés.</p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-zinc-900 dark:hover:text-white transition-colors">Twitter</a>
              <a href="#" className="hover:text-zinc-900 dark:hover:text-white transition-colors">LinkedIn</a>
              <a href="#" className="hover:text-zinc-900 dark:hover:text-white transition-colors">GitHub</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Read Mode Modal */}
      {selectedNews && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <div 
            className="absolute inset-0 bg-zinc-900/80 backdrop-blur-sm transition-opacity" 
            onClick={() => setSelectedNews(null)} 
          />
          <div className="relative bg-white dark:bg-zinc-900 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="absolute top-4 right-4 z-10 flex gap-2">
              <button 
                onClick={() => toggleBookmark(selectedNews.id)}
                className="p-2 rounded-full bg-black/20 hover:bg-black/40 backdrop-blur-md text-white transition-colors"
                title="Sauvegarder"
              >
                <Bookmark className={`w-5 h-5 ${bookmarks.includes(selectedNews.id) ? 'fill-emerald-500 text-emerald-500' : ''}`} />
              </button>
              <button 
                onClick={() => setSelectedNews(null)}
                className="p-2 rounded-full bg-black/20 hover:bg-black/40 backdrop-blur-md text-white transition-colors"
                title="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              <div className="aspect-[16/9] md:aspect-[21/9] w-full bg-zinc-100 dark:bg-zinc-800 relative">
                {selectedNews.imageUrl ? (
                  <img src={selectedNews.imageUrl} alt={selectedNews.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-800 dark:to-zinc-700" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border mb-3 ${getCategoryColor(selectedNews.category)}`}>
                    {selectedNews.category}
                  </span>
                </div>
              </div>
              
              <div className="p-6 md:p-8">
                <div className="flex items-center gap-4 text-sm text-zinc-500 dark:text-zinc-400 font-medium mb-4">
                  <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {formatRelativeDate(selectedNews.date)}</span>
                  <span className="flex items-center gap-1.5"><Globe className="w-4 h-4" /> {selectedNews.source}</span>
                </div>
                
                <h2 className="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-white mb-6 leading-tight">
                  {selectedNews.title}
                </h2>
                
                <div className="prose prose-zinc dark:prose-invert max-w-none">
                  <p className="text-lg leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {selectedNews.description}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950/50 flex justify-end">
              <a 
                href={selectedNews.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium transition-colors shadow-lg shadow-emerald-500/20"
              >
                Lire l'article complet sur {selectedNews.source} <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
