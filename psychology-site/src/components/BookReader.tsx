import { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Moon, Sun, BookOpen, FileText } from 'lucide-react';

interface BookReaderProps {
  book: any;
  onClose: () => void;
}

const BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || '';
const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

export default function BookReader({ book, onClose }: BookReaderProps) {
  const filePath = book?.file_path || '';
  const fileExt = filePath.split('.').pop()?.toLowerCase() || '';
  const hasFile = !!filePath;

  const getInitialMode = (): 'text' | 'epub' | 'pdf' => {
    if (!hasFile) return 'text';
    if (fileExt === 'pdf') return 'pdf';
    if (fileExt === 'epub') return 'epub';
    return 'text';
  };

  const [mode, setMode] = useState<'text' | 'epub' | 'pdf'>(getInitialMode);
  const [fontSize, setFontSize] = useState(18);
  const [darkMode, setDarkMode] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [loading, setLoading] = useState(hasFile);
  const [loadError, setLoadError] = useState('');
  const [epubLocation, setEpubLocation] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [scrollMode, setScrollMode] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const epubContainerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef<number>(0);
  const touchStartX = useRef<number>(0);
  const hasInitialized = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [ReactReaderModule, setReactReaderModule] = useState<any>(null);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768 || 'ontouchstart' in window;
      setIsMobile(mobile);
      if (mobile) setScrollMode(true);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const loadPdf = async () => {
    if (!filePath) return;
    setLoading(true);
    setLoadError('');
    try {
      await loadScript(PDFJS_CDN);
      const pdfjsLib = (window as any).pdfjsLib;
      if (!pdfjsLib) throw new Error('PDF.js not loaded');
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
      const loadingTask = pdfjsLib.getDocument(`${BASE_URL}${filePath}`);
      const pdf = await loadingTask.promise;
      setPdfDoc(pdf);
      setTotalPages(pdf.numPages);
      if (canvasRef.current) {
        const page = await pdf.getPage(1);
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (context) {
          const scale = isMobile ? 1.2 : 1.5;
          const viewport = page.getViewport({ scale });
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          await page.render({ canvasContext: context, viewport }).promise;
        }
      }
    } catch (error: any) {
      console.error('PDF load error:', error);
      setLoadError('PDF file load failed');
    } finally {
      setLoading(false);
    }
  };

  const renderPdfPage = async (pdf: any, pageNum: number) => {
    if (!canvasRef.current) return;
    try {
      const page = await pdf.getPage(pageNum);
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;
      const scale = isMobile ? 1.2 : 1.5;
      const viewport = page.getViewport({ scale });
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: context, viewport }).promise;
    } catch (error) {
      console.error('PDF render error:', error);
    }
  };

  useEffect(() => {
    if (mode === 'pdf' && pdfDoc) {
      renderPdfPage(pdfDoc, currentPage);
    }
  }, [currentPage, mode, pdfDoc, isMobile]);

  useEffect(() => {
    if (mode === 'epub' && !ReactReaderModule) {
      import('react-reader').then((mod) => {
        setReactReaderModule(mod);
        setLoading(false);
      }).catch((err) => {
        console.error('Failed to load react-reader:', err);
        setLoadError('Failed to load EPUB reader module');
        setLoading(false);
      });
    }
  }, [mode, ReactReaderModule]);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    if (fileExt === 'pdf') {
      loadPdf();
    } else if (fileExt === 'epub') {
      setLoading(true);
    } else {
      setLoading(false);
    }
  }, [fileExt]);

  // Swipe handling for page-turn mode (not scroll mode)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isMobile || scrollMode) return;
    const touchEndY = e.changedTouches[0].clientY;
    const touchEndX = e.changedTouches[0].clientX;
    const diffY = touchStartY.current - touchEndY;
    const diffX = touchStartX.current - touchEndX;
    const minSwipeDistance = 50;

    // Only handle vertical swipes (ignore horizontal)
    if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > minSwipeDistance) {
      if (mode === 'pdf') {
        if (diffY > 0 && currentPage < totalPages) {
          setCurrentPage(p => p + 1);
        } else if (diffY < 0 && currentPage > 1) {
          setCurrentPage(p => p - 1);
        }
      } else if (mode === 'text') {
        if (diffY > 0 && currentPage < textTotalPages) {
          setCurrentPage(p => p + 1);
        } else if (diffY < 0 && currentPage > 1) {
          setCurrentPage(p => p - 1);
        }
      }
    }
  };

  // Fix EPUB iframe sandbox to allow scripts
  useEffect(() => {
    if (mode !== 'epub') return;
    const fixIframeSandbox = () => {
      const iframes = document.querySelectorAll('iframe');
      iframes.forEach((iframe) => {
        if (iframe.hasAttribute('sandbox')) {
          iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms');
        }
      });
    };
    const interval = setInterval(fixIframeSandbox, 500);
    const timeout = setTimeout(() => clearInterval(interval), 10000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [mode]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode === 'pdf') {
        if (e.key === 'ArrowLeft' && currentPage > 1) setCurrentPage(p => p - 1);
        else if (e.key === 'ArrowRight' && currentPage < totalPages) setCurrentPage(p => p + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, currentPage, totalPages]);

  const getTextPages = () => {
    if (!book.content) return [];
    const paragraphs = book.content.split('\n\n').filter((p: string) => p.trim());
    const pages: string[][] = [];
    let currentPageContent: string[] = [];
    paragraphs.forEach((para: string) => {
      currentPageContent.push(para);
      if (currentPageContent.length >= 10) {
        pages.push([...currentPageContent]);
        currentPageContent = [];
      }
    });
    if (currentPageContent.length > 0) pages.push(currentPageContent);
    return pages.length > 0 ? pages : [paragraphs];
  };

  const textPages = mode === 'text' ? getTextPages() : [];
  const textTotalPages = textPages.length;

  const renderParagraph = (paragraph: string, index: number) => {
    const isHeading = /^Chapter\s+\d+|^Section\s+\d+|^\d+\./.test(paragraph.trim());
    if (isHeading) return <h2 key={index} className="text-xl font-bold mt-6 mb-3 border-b border-gray-200 pb-2">{paragraph}</h2>;
    if (paragraph.startsWith('- ')) {
      return (
        <ul key={index} className="list-disc list-inside my-2 space-y-1">
          {paragraph.split('\n').map((item, i) => <li key={i}>{item.replace('- ', '')}</li>)}
        </ul>
      );
    }
    return <p key={index} className="indent-8 my-3 leading-relaxed">{paragraph}</p>;
  };

  const ReactReader = ReactReaderModule?.ReactReader;
  const ReactReaderStyle = ReactReaderModule?.ReactReaderStyle;

  const getEpubStyles = () => {
    const baseStyles = {
      ...ReactReaderStyle,
      container: {
        ...ReactReaderStyle?.container,
        background: darkMode ? '#111827' : '#ffffff',
      },
    };

    if (isMobile && scrollMode) {
      return {
        ...baseStyles,
        readerArea: {
          ...baseStyles?.readerArea,
          overflow: 'auto',
          WebkitOverflowScrolling: 'touch',
        },
      };
    }

    return baseStyles;
  };

  // Get all text content for scroll mode
  const allTextParagraphs = book.content ? book.content.split('\n\n').filter((p: string) => p.trim()) : [];

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${darkMode ? 'bg-gray-900 text-gray-100' : 'bg-white text-gray-800'}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Header */}
      <div className={`flex items-center justify-between px-4 py-3 border-b ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
        <div className="flex items-center space-x-4">
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition"><X size={20} /></button>
          <h2 className="font-bold text-lg truncate max-w-md">{book.title}</h2>
          <span className="text-sm text-gray-500 hidden sm:inline">{book.author}</span>
        </div>
        <div className="flex items-center space-x-2">
          {isMobile && (
            <button
              onClick={() => setScrollMode(!scrollMode)}
              className={`p-2 rounded-lg transition text-xs ${scrollMode ? 'bg-primary text-white' : 'hover:bg-gray-200'}`}
              title={scrollMode ? '翻页模式' : '滚动模式'}
            >
              {scrollMode ? '滚动' : '翻页'}
            </button>
          )}
          {hasFile && (
            <div className="flex items-center space-x-1 mr-2">
              {fileExt === 'epub' && (
                <button
                  onClick={() => setMode('epub')}
                  className={`p-2 rounded-lg transition text-xs flex items-center space-x-1 ${mode === 'epub' ? 'bg-primary text-white' : 'hover:bg-gray-200'}`}
                >
                  <BookOpen size={14} /><span>EPUB</span>
                </button>
              )}
              {fileExt === 'pdf' && (
                <button
                  onClick={() => { setMode('pdf'); if (!pdfDoc) loadPdf(); }}
                  className={`p-2 rounded-lg transition text-xs flex items-center space-x-1 ${mode === 'pdf' ? 'bg-primary text-white' : 'hover:bg-gray-200'}`}
                >
                  <FileText size={14} /><span>PDF</span>
                </button>
              )}
              <button
                onClick={() => setMode('text')}
                className={`p-2 rounded-lg transition text-xs flex items-center space-x-1 ${mode === 'text' ? 'bg-primary text-white' : 'hover:bg-gray-200'}`}
              >
                <FileText size={14} /><span>Text</span>
              </button>
            </div>
          )}
          <button onClick={() => setFontSize(s => Math.max(12, s - 2))} className="p-2 hover:bg-gray-200 rounded-lg transition" title="Decrease font"><ZoomOut size={18} /></button>
          <span className="text-sm w-8 text-center">{fontSize}</span>
          <button onClick={() => setFontSize(s => Math.min(32, s + 2))} className="p-2 hover:bg-gray-200 rounded-lg transition" title="Increase font"><ZoomIn size={18} /></button>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 hover:bg-gray-200 rounded-lg transition" title={darkMode ? 'Light mode' : 'Dark mode'}>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
        </div>
      </div>

      {/* Content Area */}
      <div ref={scrollContainerRef} className="flex-1 overflow-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
        {loading && (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="ml-3 text-text-muted">Loading book content...</p>
          </div>
        )}

        {loadError && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-red-500 mb-4">{loadError}</p>
              {hasFile && (
                <a
                  href={`${BASE_URL}${filePath}`}
                  download
                  className="bg-primary text-white px-4 py-2 rounded-lg inline-block"
                >
                  Download File
                </a>
              )}
              <button onClick={() => { setLoadError(''); setMode('text'); }} className="ml-2 px-4 py-2 border border-border-light rounded-lg">View Text</button>
            </div>
          </div>
        )}

        {/* PDF Mode */}
        {mode === 'pdf' && !loading && !loadError && (
          <div className="flex flex-col items-center py-8">
            <canvas ref={canvasRef} className="shadow-lg max-w-full" style={{ maxHeight: '80vh' }} />
            <div className="flex items-center space-x-4 mt-4">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1} className="p-2 hover:bg-gray-200 rounded-lg disabled:opacity-50"><ChevronLeft size={20} /></button>
              <span className="text-sm">Page {currentPage} / {totalPages}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages} className="p-2 hover:bg-gray-200 rounded-lg disabled:opacity-50"><ChevronRight size={20} /></button>
            </div>
          </div>
        )}

        {/* EPUB Mode */}
        {mode === 'epub' && !loading && !loadError && ReactReader && (
          <div
            ref={epubContainerRef}
            className="h-full"
            style={{
              height: 'calc(100vh - 60px)',
              overflow: isMobile && scrollMode ? 'auto' : 'hidden',
              touchAction: isMobile && scrollMode ? 'pan-y' : 'auto',
            }}
          >
            <ReactReader
              url={`${BASE_URL}${filePath}`}
              location={epubLocation}
              locationChanged={(loc: string) => setEpubLocation(loc)}
              styles={getEpubStyles()}
              swipeable={isMobile && !scrollMode}
              epubOptions={{
                allowScriptedContent: true,
              }}
            />
          </div>
        )}

        {/* Text Mode - Scroll Mode (Mobile) */}
        {mode === 'text' && !loading && !loadError && isMobile && scrollMode && (
          <div className="flex justify-center">
            <div
              className="w-full px-4 py-6"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: '1.8',
                maxWidth: '100%',
              }}
            >
              {allTextParagraphs.length > 0 ? (
                allTextParagraphs.map((para: string, idx: number) => renderParagraph(para, idx))
              ) : (
                <div className="text-center text-gray-500 py-16"><BookOpen size={48} className="mx-auto mb-4 opacity-50" /><p>No content</p></div>
              )}
            </div>
          </div>
        )}

        {/* Text Mode - Page Mode (Desktop or Mobile non-scroll) */}
        {mode === 'text' && !loading && !loadError && (!isMobile || !scrollMode) && (
          <div className="flex justify-center py-8">
            <div className="w-full max-w-3xl px-8" style={{ fontSize: `${fontSize}px`, lineHeight: '1.8' }}>
              {textPages.length > 0 ? (
                textPages[currentPage - 1]?.map((para: string, idx: number) => renderParagraph(para, idx))
              ) : (
                <div className="text-center text-gray-500 py-16"><BookOpen size={48} className="mx-auto mb-4 opacity-50" /><p>No content</p></div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Text Page Navigation - Only in page mode */}
      {mode === 'text' && textTotalPages > 1 && (!isMobile || !scrollMode) && (
        <div className={`flex items-center justify-center space-x-4 px-4 py-3 border-t ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1} className="p-2 hover:bg-gray-200 rounded-lg disabled:opacity-50"><ChevronLeft size={20} /></button>
          <span className="text-sm">Page {currentPage} / {textTotalPages}</span>
          <button onClick={() => setCurrentPage(p => Math.min(textTotalPages, p + 1))} disabled={currentPage >= textTotalPages} className="p-2 hover:bg-gray-200 rounded-lg disabled:opacity-50"><ChevronRight size={20} /></button>
        </div>
      )}
    </div>
  );
}
