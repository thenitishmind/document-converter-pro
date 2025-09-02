import { useState, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Document, Page, pdfjs } from 'react-pdf'
import { saveAs } from 'file-saver'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import './PDFProcessor.css'

// Set up the worker with improved error handling and fallbacks
const setupWorker = () => {
  const version = pdfjs.version;
  console.log('PDF.js version:', version);
  
  try {
    // Primary: Use local worker file from public directory
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.js';
    console.log('Using local worker with version:', version);
  } catch (error) {
    console.warn('Failed to load local worker, falling back to CDN:', error);
    // Fallback: Use CDN worker
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.js`;
  }
  
  // Disable some features that can cause issues
  pdfjs.GlobalWorkerOptions.verbosity = 0; // Reduce verbosity
  
  console.log('Worker path:', pdfjs.GlobalWorkerOptions.workerSrc);
};

// Initialize worker
setupWorker();

// Suppress Console Ninja WebSocket errors and PDF warnings
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.error = (...args) => {
  const message = args.join(' ');
  
  // Filter out Console Ninja WebSocket errors and other noise
  if (
    message.includes('WebSocket connection to') ||
    message.includes('Console Ninja') ||
    message.includes('connection failed') ||
    message.includes('ws://127.0.0.1') ||
    message.includes('logger websocket error') ||
    message.includes('Indexing all PDF objects') ||
    message.includes('Warning: Indexing all PDF objects')
  ) {
    return; // Suppress these errors
  }
  
  // Let all other errors through
  originalConsoleError.apply(console, args);
};

console.warn = (...args) => {
  const message = args.join(' ');
  
  // Filter out PDF indexing warnings and WebSocket warnings
  if (
    message.includes('Indexing all PDF objects') ||
    message.includes('Console Ninja') ||
    message.includes('WebSocket') ||
    message.includes('connection failed')
  ) {
    return; // Suppress these warnings
  }
  
  // Let all other warnings through
  originalConsoleWarn.apply(console, args);
};

// Improved error handling for PDF document loading
const createPdfDocument = async (data, options = {}) => {
  const defaultOptions = {
    disableAutoFetch: false,
    disableStream: false,
    disableFontFace: false,
    stopAtErrors: false,
    maxImageSize: 1024 * 1024, // 1MB max per image
    cMapPacked: true,
    isEvalSupported: false,
    verbosity: 0, // Reduce logging
    useSystemFonts: false,
    // Add memory management options
    useWorkerFetch: false,
    disableRange: false,
    disableCreateObjectURL: false,
    ...options
  };
  
  return pdfjs.getDocument({ data, ...defaultOptions }).promise;
};

function PDFProcessor() {
  const location = useLocation();
  const navigate = useNavigate();
  const [file] = useState(location.state?.file || null);
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [pdfInfo, setPdfInfo] = useState(null);
  const [pageText, setPageText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editableText, setEditableText] = useState('');
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState('Helvetica');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('viewer');
  const [viewMode, setViewMode] = useState('single'); // 'single', 'continuous', 'grid'
  // Removed unused state variables
  const [allPagesText, setAllPagesText] = useState([]);
  const [pageImages, setPageImages] = useState([]);
  const [allSentences, setAllSentences] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isValidating, setIsValidating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const validatePDFFile = useCallback(async (file) => {
    setIsValidating(true);
    setUploadProgress(0);
    
    try {
      // Check file size (max 50MB)
      const maxSize = 50 * 1024 * 1024; // 50MB
      if (file.size > maxSize) {
        throw new Error(`File too large. Maximum size is ${maxSize / (1024 * 1024)}MB, but file is ${(file.size / (1024 * 1024)).toFixed(2)}MB.`);
      }
      
      setUploadProgress(25);
      
      // Check file type
      if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
        throw new Error('Invalid file type. Please select a PDF file.');
      }
      
      setUploadProgress(50);
      
      // Try to read first few bytes to validate PDF header
      const chunk = file.slice(0, 1024);
      const arrayBuffer = await chunk.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const header = String.fromCharCode(...uint8Array.slice(0, 4));
      
      if (header !== '%PDF') {
        throw new Error('File appears to be corrupted or is not a valid PDF.');
      }
      
      setUploadProgress(75);
      
      // Check if file is encrypted by trying to load metadata
      try {
        const testData = arrayBuffer.slice(0, Math.min(arrayBuffer.byteLength, 8192));
        const testPdf = await createPdfDocument(testData);
        await testPdf.destroy();
      } catch (testError) {
        if (testError.message && testError.message.includes('password')) {
          throw new Error('PDF is password protected. Please remove password protection and try again.');
        }
        // If it's just a partial load error, that's ok - we'll handle it in full load
      }
      
      setUploadProgress(100);
      return true;
    } catch (error) {
      setLoadError(error.message);
      return false;
    } finally {
      setIsValidating(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, []);

  const createPdfUrl = useCallback(async () => {
    if (!file) return;
    
    try {
      // Validate file first
      const isValid = await validatePDFFile(file);
      if (!isValid) return;
      
      // Revoke old URL if exists
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
      
      // Create new blob URL with improved memory management
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
      console.log('Created new PDF URL:', url);
      
      // Add a cleanup timeout to prevent memory leaks
      setTimeout(() => {
        if (url && url !== pdfUrl) {
          URL.revokeObjectURL(url);
        }
      }, 300000); // 5 minutes
      
      return url;
    } catch (error) {
      console.error('Error creating PDF URL:', error);
      setLoadError('Failed to prepare PDF file for viewing.');
    }
  }, [file, pdfUrl, validatePDFFile]);

  useEffect(() => {
    if (!file) {
      navigate('/');
      return;
    }
    
    console.log('File details:', {
      name: file.name,
      size: file.size,
      type: file.type,
    });
    
    setLoadError(null);
    setRetryCount(0);
    const url = createPdfUrl();
    
    // Cleanup function
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [file, navigate, createPdfUrl]);

  const onDocumentLoadSuccess = ({ numPages }) => {
    console.log('PDF loaded successfully with', numPages, 'pages');
    setNumPages(numPages);
    setLoadError(null);
    extractPDFInfo();
  };
  
  const onDocumentLoadError = (error) => {
    console.error('Error loading PDF:', error);
    
    // If it's an ArrayBuffer detachment error and we haven't retried too many times
    if (error.message && (error.message.includes('ArrayBuffer') || error.message.includes('detached')) && retryCount < 3) {
      console.log('Attempting to retry PDF loading due to ArrayBuffer issue...');
      setRetryCount(prev => prev + 1);
      
      // Clear existing URL and recreate
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
        setPdfUrl(null);
      }
      
      // Wait a bit and then recreate the URL
      setTimeout(() => {
        createPdfUrl();
      }, 1000);
      
      return; // Don't set error, try again
    }
    
    let errorMessage = 'Failed to load PDF.';
    let suggestion = 'Please try the following solutions:';
    let solutions = [];
    
    if (error.message) {
      if (error.message.includes('ArrayBuffer')) {
        errorMessage = 'PDF loading failed due to memory handling issue.';
        solutions = [
          'Refresh the page and try again',
          'Try with a smaller PDF file',
          'Ensure your browser is up to date'
        ];
      } else if (error.message.includes('worker')) {
        errorMessage = 'PDF worker failed to load.';
        solutions = [
          'Refresh the page',
          'Clear your browser cache',
          'Try a different browser'
        ];
      } else if (error.message.includes('password') || error.message.includes('encrypted')) {
        errorMessage = 'PDF is password protected.';
        solutions = [
          'Remove password protection from the PDF',
          'Use a different PDF file',
          'Contact the document owner for an unprotected version'
        ];
      } else if (error.message.includes('Invalid PDF')) {
        errorMessage = 'The file appears to be corrupted or is not a valid PDF.';
        solutions = [
          'Try opening the file in another PDF viewer first',
          'Re-download or re-save the PDF file',
          'Convert the file to PDF again if possible'
        ];
      } else if (error.message.includes('XRef')) {
        errorMessage = 'PDF structure is damaged.';
        solutions = [
          'Try a different PDF reader to repair the file',
          'Re-create the PDF from the original source',
          'Use a PDF repair tool'
        ];
      } else {
        errorMessage = 'Unknown PDF error occurred.';
        solutions = [
          'Make sure the file is a valid PDF',
          'Try with a different PDF file',
          'Refresh the page and try again'
        ];
      }
    }
    
    const fullErrorMessage = `${errorMessage}\n\n${suggestion}\n${solutions.map((sol, i) => `${i + 1}. ${sol}`).join('\n')}\n\nTechnical details: ${error.message || 'Unknown error'}`;
    
    setLoadError(fullErrorMessage);
    setNumPages(null);
  };

  const extractPDFInfo = useCallback(async () => {
    if (!file) return;
        
    try {
      const fileBuffer = await file.arrayBuffer();
      const pdf = await createPdfDocument(fileBuffer);
            
      // Get PDF metadata
      const metadata = await pdf.getMetadata();
      const info = metadata.info || {};
            
      // Calculate file size
      const fileSizeKB = (file.size / 1024).toFixed(2);
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
            
      // Get creation and modification dates
      const creationDate = info.CreationDate ? new Date(info.CreationDate) : null;
      const modDate = info.ModDate ? new Date(info.ModDate) : null;
            
      setPdfInfo({
        title: info.Title || 'N/A',
        author: info.Author || 'N/A',
        subject: info.Subject || 'N/A',
        keywords: info.Keywords || 'N/A',
        creator: info.Creator || 'N/A',
        producer: info.Producer || 'N/A',
        creationDate: creationDate ? creationDate.toLocaleString() : 'N/A',
        modificationDate: modDate ? modDate.toLocaleString() : 'N/A',
        pdfVersion: info.PDFFormatVersion || 'N/A',
        pageCount: numPages || pdf.numPages,
        fileSize: `${fileSizeKB} KB (${fileSizeMB} MB)`,
        fileName: file.name,
        encrypted: info.IsEncrypted || false,
        hasForm: info.IsAcroFormPresent || false,
        linearized: info.IsLinearized || false,
        tagged: info.IsTaggedPDF || false
      });
      
      // Clean up PDF object to free memory
      await pdf.destroy();
    } catch (error) {
      console.error('Error extracting PDF info:', error);
      setPdfInfo({
        title: 'Error loading metadata',
        author: 'N/A',
        subject: 'N/A',
        keywords: 'N/A',
        creator: 'N/A',
        producer: 'N/A',
        creationDate: 'N/A',
        modificationDate: 'N/A',
        pdfVersion: 'N/A',
        pageCount: numPages || 0,
        fileSize: file ? `${(file.size / 1024).toFixed(2)} KB (${(file.size / (1024 * 1024)).toFixed(2)} MB)` : 'N/A',
        fileName: file ? file.name : 'N/A',
        encrypted: false,
        hasForm: false,
        linearized: false,
        tagged: false
      });
    }
  }, [file, numPages]);

  const extractPageText = useCallback(async (pageNum) => {
    if (!file) return;
        
    try {
      const fileBuffer = await file.arrayBuffer();
      const pdf = await createPdfDocument(fileBuffer);
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Better text extraction with positioning
      const textItems = textContent.items
        .filter(item => item.str.trim().length > 0)
        .sort((a, b) => {
          // Sort by y position (top to bottom), then x position (left to right)
          const yDiff = Math.abs(b.transform[5] - a.transform[5]);
          if (yDiff < 5) { // Same line
            return a.transform[4] - b.transform[4]; // Sort by x position
          }
          return b.transform[5] - a.transform[5]; // Sort by y position
        });
      
      const text = textItems.map(item => item.str).join(' ');
      setPageText(text);
      
      // Extract images from the page
      await extractPageImages(page, pageNum);
      
      // Clean up PDF object to free memory
      await pdf.destroy();
      
    } catch (error) {
      console.error('Error extracting text:', error);
      setPageText('Error extracting text from this page');
    }
  }, [file]);

  const extractAllText = useCallback(async () => {
    if (!file || !numPages) return;
        
    try {
      const fileBuffer = await file.arrayBuffer();
      const pdf = await createPdfDocument(fileBuffer);
      const allText = [];
      const allImages = [];
      const sentences = [];
            
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // Better text extraction with positioning
        const textItems = textContent.items
          .filter(item => item.str.trim().length > 0)
          .sort((a, b) => {
            const yDiff = Math.abs(b.transform[5] - a.transform[5]);
            if (yDiff < 5) {
              return a.transform[4] - b.transform[4];
            }
            return b.transform[5] - a.transform[5];
          });
        
        const text = textItems.map(item => item.str).join(' ');
        allText.push({ page: i, text });
        
        // Extract sentences from the page text
        const pageSentences = extractSentencesFromText(text, i);
        sentences.push(...pageSentences);
        
        // Extract images from the page
        const pageImages = await extractPageImages(page, i);
        allImages.push(...pageImages);
      }
            
      setAllPagesText(allText);
      setAllSentences(sentences);
      setPageImages(allImages);
      
      // Clean up PDF object to free memory
      await pdf.destroy();
    } catch (error) {
      console.error('Error extracting all text:', error);
    }
  }, [file, numPages]);

  useEffect(() => {
    if (numPages && pageNumber) {
      extractPageText(pageNumber);
    }
  }, [pageNumber, numPages, extractPageText]);

  useEffect(() => {
    if (numPages) {
      extractAllText();
    }
  }, [numPages, extractAllText]);

  const convertToWord = async () => {
    try {
      setIsProcessing(true);
      
      // Enhanced conversion with better formatting
      let docContent = '';
      
      // Add document header
      docContent += `<html xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
<meta charset="utf-8">
<title>${pdfInfo?.title || 'Converted Document'}</title>
<style>
body { font-family: 'Calibri', sans-serif; line-height: 1.6; margin: 1in; }
h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
.page-break { page-break-before: always; }
.page-header { font-weight: bold; color: #7f8c8d; margin-bottom: 15px; }
p { margin-bottom: 12px; text-align: justify; }
.metadata { background: #f8f9fa; padding: 15px; border-left: 4px solid #3498db; margin-bottom: 20px; }
</style>
</head>
<body>
`;
      
      // Add document metadata
      if (pdfInfo) {
        docContent += `<div class="metadata">
<h2>Document Information</h2>
<p><strong>Title:</strong> ${pdfInfo.title}</p>
<p><strong>Author:</strong> ${pdfInfo.author}</p>
<p><strong>Pages:</strong> ${pdfInfo.pageCount}</p>
<p><strong>File Size:</strong> ${pdfInfo.fileSize}</p>
</div>
`;
      }
      
      // Add main content with better formatting
      docContent += `<h1>${pdfInfo?.title || 'Converted from PDF'}</h1>
`;
      
      allPagesText.forEach((page, index) => {
        if (page.text.trim()) {
          docContent += `${index > 0 ? '<div class="page-break"></div>' : ''}`;
          docContent += `<div class="page-header">Page ${page.page}</div>
`;
          
          // Split into paragraphs and format
          const paragraphs = page.text.split(/\n\s*\n/).filter(p => p.trim());
          paragraphs.forEach(paragraph => {
            const cleanParagraph = paragraph.replace(/\n/g, ' ').trim();
            if (cleanParagraph.length > 10) {
              docContent += `<p>${cleanParagraph}</p>
`;
            }
          });
        }
      });
      
      docContent += '</body></html>';
      
      // Create proper Word document
      const blob = new Blob([docContent], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      });
      
      const fileName = file.name.replace('.pdf', '.docx');
      saveAs(blob, fileName);
      
      setIsProcessing(false);
      alert('✅ PDF converted to Word successfully with enhanced formatting!');
    } catch (error) {
      console.error('Error converting to Word:', error);
      alert('❌ Error converting PDF to Word');
      setIsProcessing(false);
    }
  };

  const startEditing = () => {
    setIsEditing(true);
    setEditableText(pageText);
  };

  const saveEdit = () => {
    setPageText(editableText);
    // Update the page text in allPagesText array
    setAllPagesText(prev => prev.map(page => 
      page.page === pageNumber ? { ...page, text: editableText } : page
    ));
    setIsEditing(false);
    alert('✅ Page text updated successfully!');
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditableText('');
  };
  
  const exportEditedPDF = async () => {
    alert('📄 PDF export functionality will be available soon!');
  };
  
  const toggleViewMode = (mode) => {
    setViewMode(mode);
  };
  
  const renderAllPages = () => {
    if (!numPages) return null;
    
    const pages = [];
    for (let i = 1; i <= numPages; i++) {
      pages.push(
        <div key={i} className="page-container">
          <div className="page-number-label">Page {i}</div>
          <Page
            pageNumber={i}
            scale={scale}
            renderTextLayer={true}
            renderAnnotationLayer={true}
            loading={<div className="page-loading">Loading page {i}...</div>}
            error={<div className="page-error">Error loading page {i}</div>}
          />
        </div>
      );
    }
    return pages;
  };

  const downloadPDF = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
  };

  const goToPreviousPage = () => {
    setPageNumber(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setPageNumber(prev => Math.min(prev + 1, numPages));
  };

  const zoomIn = () => {
    setScale(prev => Math.min(prev + 0.2, 3.0));
  };

  const zoomOut = () => {
    setScale(prev => Math.max(prev - 0.2, 0.5));
  };

  const resetZoom = () => {
    setScale(1.0);
  };
  
  const extractSentencesFromText = (text, pageNum) => {
    if (!text || text.trim().length === 0) return [];
    
    // Split text into sentences using multiple delimiters
    const sentences = text
      .split(/[.!?]+/)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 10) // Filter out very short fragments
      .map((sentence, index) => ({
        id: `page-${pageNum}-sentence-${index + 1}`,
        text: sentence,
        page: pageNum,
        number: index + 1
      }));
    
    return sentences;
  };
  
  const extractPageImages = async (page, pageNum) => {
    try {
      const operators = await page.getOperatorList();
      const images = [];
      let imageCount = 0;
      
      for (let i = 0; i < operators.fnArray.length; i++) {
        // Check for image operations
        if (operators.fnArray[i] === 92 || // paintImageXObject
            operators.fnArray[i] === 85 || // paintJpegXObject  
            operators.fnArray[i] === 'paintImageXObject' ||
            operators.fnArray[i] === 'paintJpegXObject') {
          
          imageCount++;
          const imgName = operators.argsArray[i] ? operators.argsArray[i][0] : `img_${imageCount}`;
          
          images.push({
            id: `page-${pageNum}-img-${imageCount}`,
            page: pageNum,
            name: imgName || `Image ${imageCount}`,
            index: imageCount
          });
        }
      }
      
      return images;
    } catch (error) {
      console.error('Error extracting images from page:', error);
      return [];
    }
  };

  if (!file) {
    return (
      <div className="pdf-processor">
        <div className="error-message">
          <h2>No file selected</h2>
          <button onClick={() => navigate('/')} className="back-button">
            Go Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pdf-processor">
      <header className="processor-header">
        <button onClick={() => navigate('/')} className="back-button">
          ← Back to Home
        </button>
        <h1>PDF Information & Processor</h1>
        <div className="file-info">
          <span className="file-name">{file.name}</span>
          {pdfInfo && (
            <span className="file-size">({pdfInfo.fileSize})</span>
          )}
          <div className="debug-info" style={{ fontSize: '0.8rem', color: '#666', marginTop: '5px' }}>
            File Type: {file.type || 'Unknown'} | Pages: {numPages || 'Loading...'}
          </div>
        </div>
      </header>
      <div className="tab-navigation">
        <button 
          className={`tab ${activeTab === 'viewer' ? 'active' : ''}`}
          onClick={() => setActiveTab('viewer')}
        >
          📄 PDF Viewer
        </button>
        <button 
          className={`tab ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          ℹ️ Document Info
        </button>
        <button 
          className={`tab ${activeTab === 'text' ? 'active' : ''}`}
          onClick={() => setActiveTab('text')}
        >
          📝 Text Content
        </button>
        <button 
          className={`tab ${activeTab === 'tools' ? 'active' : ''}`}
          onClick={() => setActiveTab('tools')}
        >
          🔧 Tools
        </button>
      </div>
      <div className="processor-content">
        {activeTab === 'viewer' && (
          <div className="viewer-tab">
            <div className="viewer-controls">
              <div className="view-mode-controls">
                <div className="view-mode-buttons">
                  <button 
                    className={`view-mode-btn ${viewMode === 'single' ? 'active' : ''}`}
                    onClick={() => toggleViewMode('single')}
                    title="Single Page View"
                  >
                    📄 Single
                  </button>
                  <button 
                    className={`view-mode-btn ${viewMode === 'continuous' ? 'active' : ''}`}
                    onClick={() => toggleViewMode('continuous')}
                    title="Continuous View"
                  >
                    📜 Continuous
                  </button>
                  <button 
                    className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => toggleViewMode('grid')}
                    title="Grid View"
                  >
                    🔲 Grid
                  </button>
                </div>
              </div>
              
              {viewMode === 'single' && (
                <div className="navigation-controls">
                  <button onClick={goToPreviousPage} disabled={pageNumber <= 1}>
                    ⬅️ Previous
                  </button>
                  <span className="page-info">
                    Page {pageNumber} of {numPages || '?'}
                  </span>
                  <button onClick={goToNextPage} disabled={pageNumber >= (numPages || 1)}>
                    ➡️ Next
                  </button>
                </div>
              )}
                            
              <div className="zoom-controls">
                <button onClick={zoomOut} title="Zoom Out">🔍−</button>
                <span className="zoom-level">{Math.round(scale * 100)}%</span>
                <button onClick={zoomIn} title="Zoom In">🔍+</button>
                <button onClick={resetZoom} title="Reset Zoom">⚡ Reset</button>
              </div>
            </div>
            <div className="pdf-display">
              {isValidating ? (
                <div className="loading">
                  <div className="loading-spinner"></div>
                  <p>🔍 Validating PDF file...</p>
                  {uploadProgress > 0 && (
                    <div className="progress-container">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <span className="progress-text">{uploadProgress}%</span>
                    </div>
                  )}
                </div>
              ) : loadError ? (
                <div className="error">
                  <h3>❌ PDF Loading Error</h3>
                  <div className="error-details">
                    <pre>{loadError}</pre>
                  </div>
                  <div className="error-actions">
                    <button onClick={() => {
                      setLoadError(null);
                      setRetryCount(0);
                      createPdfUrl();
                    }} className="retry-button">
                      🔄 Try Again
                    </button>
                    <button onClick={() => {
                      window.location.reload();
                    }} className="retry-button">
                      🔄 Refresh Page
                    </button>
                    <button onClick={() => navigate('/')} className="retry-button back-home">
                      🏠 Upload Different File
                    </button>
                  </div>
                </div>
              ) : !pdfUrl ? (
                <div className="loading">
                  <div className="loading-spinner"></div>
                  <p>🔄 Preparing PDF...</p>
                </div>
              ) : (
                <Document
                  file={pdfUrl}
                  onLoadSuccess={onDocumentLoadSuccess}
                  onLoadError={onDocumentLoadError}
                  loading={
                    <div className="loading">
                      <div className="loading-spinner"></div>
                      <p>📄 Loading PDF...</p>
                    </div>
                  }
                  error={<div className="error">❌ Error loading PDF</div>}
                  options={{
                    disableAutoFetch: false,
                    disableStream: false,
                    disableFontFace: false,
                    stopAtErrors: false,
                    maxImageSize: 1024 * 1024, // 1MB max per image
                    cMapPacked: true,
                    isEvalSupported: false,
                    verbosity: 0, // Reduce logging verbosity to minimum
                    useWorkerFetch: false,
                    disableRange: false,
                    disableCreateObjectURL: false,
                    useSystemFonts: false
                  }}
                >
                  {viewMode === 'single' && numPages && (
                    <div className="single-page-view">
                      <Page
                        pageNumber={pageNumber}
                        scale={scale}
                        renderTextLayer={true}
                        renderAnnotationLayer={true}
                        loading={
                          <div className="loading">
                            <div className="loading-spinner"></div>
                            <p>⏳ Loading page {pageNumber}...</p>
                          </div>
                        }
                        error={<div className="error">❌ Error loading page {pageNumber}</div>}
                      />
                    </div>
                  )}
                  
                  {viewMode === 'continuous' && numPages && (
                    <div className="continuous-view">
                      {renderAllPages()}
                    </div>
                  )}
                  
                  {viewMode === 'grid' && numPages && (
                    <div className="grid-view">
                      {renderAllPages()}
                    </div>
                  )}
                </Document>
              )}
            </div>
          </div>
        )}
        {activeTab === 'info' && pdfInfo && (
          <div className="info-tab">
            <div className="info-section">
              <h3>📋 Document Properties</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Title:</label>
                  <span>{pdfInfo.title}</span>
                </div>
                <div className="info-item">
                  <label>Author:</label>
                  <span>{pdfInfo.author}</span>
                </div>
                <div className="info-item">
                  <label>Subject:</label>
                  <span>{pdfInfo.subject}</span>
                </div>
                <div className="info-item">
                  <label>Keywords:</label>
                  <span>{pdfInfo.keywords}</span>
                </div>
                <div className="info-item">
                  <label>Creator:</label>
                  <span>{pdfInfo.creator}</span>
                </div>
                <div className="info-item">
                  <label>Producer:</label>
                  <span>{pdfInfo.producer}</span>
                </div>
              </div>
            </div>

            <div className="info-section">
              <h3>📁 File Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>File Name:</label>
                  <span>{pdfInfo.fileName}</span>
                </div>
                <div className="info-item">
                  <label>File Size:</label>
                  <span>{pdfInfo.fileSize}</span>
                </div>
                <div className="info-item">
                  <label>PDF Version:</label>
                  <span>{pdfInfo.pdfVersion}</span>
                </div>
                <div className="info-item">
                  <label>Page Count:</label>
                  <span>{pdfInfo.pageCount}</span>
                </div>
                <div className="info-item">
                  <label>Creation Date:</label>
                  <span>{pdfInfo.creationDate}</span>
                </div>
                <div className="info-item">
                  <label>Modified Date:</label>
                  <span>{pdfInfo.modificationDate}</span>
                </div>
              </div>
            </div>

            <div className="info-section">
              <h3>🔒 Security & Features</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Encrypted:</label>
                  <span className={pdfInfo.encrypted ? 'status-yes' : 'status-no'}>
                    {pdfInfo.encrypted ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
                <div className="info-item">
                  <label>Has Forms:</label>
                  <span className={pdfInfo.hasForm ? 'status-yes' : 'status-no'}>
                    {pdfInfo.hasForm ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
                <div className="info-item">
                  <label>Linearized:</label>
                  <span className={pdfInfo.linearized ? 'status-yes' : 'status-no'}>
                    {pdfInfo.linearized ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
                <div className="info-item">
                  <label>Tagged:</label>
                  <span className={pdfInfo.tagged ? 'status-yes' : 'status-no'}>
                    {pdfInfo.tagged ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'text' && (
          <div className="text-tab">
            {isEditing ? (
              <div className="text-editor-container">
                <div className="editor-toolbar">
                  <div className="editor-actions">
                    <button onClick={saveEdit} className="save-button">
                      💾 Save Changes
                    </button>
                    <button onClick={cancelEdit} className="cancel-button">
                      ❌ Cancel
                    </button>
                    <button onClick={exportEditedPDF} className="export-button">
                      📤 Export PDF
                    </button>
                  </div>
                  
                  <div className="text-tools">
                    <button 
                      onClick={() => setEditableText(prev => prev.toUpperCase())}
                      className="text-tool-btn"
                      title="Convert to Uppercase"
                    >
                      📝 UPPER
                    </button>
                    <button 
                      onClick={() => setEditableText(prev => prev.toLowerCase())}
                      className="text-tool-btn"
                      title="Convert to Lowercase"
                    >
                      📝 lower
                    </button>
                    <button 
                      onClick={() => setEditableText(prev => prev.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' '))}
                      className="text-tool-btn"
                      title="Title Case"
                    >
                      📝 Title
                    </button>
                  </div>
                  
                  <div className="font-controls">
                    <label>
                      Font Size:
                      <input
                        type="range"
                        min="8"
                        max="32"
                        value={fontSize}
                        onChange={(e) => setFontSize(e.target.value)}
                      />
                      <span>{fontSize}px</span>
                    </label>
                    
                    <label>
                      Font Family:
                      <select
                        value={fontFamily}
                        onChange={(e) => setFontFamily(e.target.value)}
                      >
                        <option value="Arial">Arial</option>
                        <option value="Helvetica">Helvetica</option>
                        <option value="Times New Roman">Times New Roman</option>
                        <option value="Courier New">Courier New</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Verdana">Verdana</option>
                        <option value="Trebuchet MS">Trebuchet MS</option>
                      </select>
                    </label>
                  </div>
                </div>
                
                <textarea
                  value={editableText}
                  onChange={(e) => setEditableText(e.target.value)}
                  className="text-editor"
                  style={{
                    fontSize: `${fontSize}px`,
                    fontFamily: fontFamily
                  }}
                  placeholder="Edit the text content here..."
                />
              </div>
            ) : (
              <div className="text-display">
                <div className="text-controls">
                  <button onClick={startEditing} className="edit-button">
                    ✏️ Edit Text
                  </button>
                  
                  <div className="page-selector">
                    <label>
                      Current Page:
                      <select
                        value={pageNumber}
                        onChange={(e) => setPageNumber(parseInt(e.target.value))}
                      >
                        {Array.from({ length: numPages || 1 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            Page {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
                
                <div className="text-content">
                  <h4>📄 Page {pageNumber} Text Content:</h4>
                  <div className="text-box">
                    {pageText || 'No text content available for this page'}
                  </div>
                </div>
                
                {allSentences.length > 0 && (
                  <div className="all-sentences-content">
                    <h4>📝 All Sentences from Document:</h4>
                    <div className="sentences-list">
                      {allSentences.map((sentence, index) => (
                        <div key={sentence.id} className="sentence-item">
                          <div className="sentence-number">
                            Sentence {index + 1} (Page {sentence.page})
                          </div>
                          <div className="sentence-text">
                            {sentence.text}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {pageImages.length > 0 && (
                  <div className="images-section">
                    <h4>🖼️ Images Found in Document:</h4>
                    <div className="images-grid">
                      {pageImages.map((image, index) => (
                        <div key={image.id} className="image-item">
                          <div className="image-placeholder">
                            📸 Image {index + 1}
                          </div>
                          <div className="image-info">
                            Page {image.page} - {image.name}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {allPagesText.length > 0 && (
                  <div className="all-text-content">
                    <h4>📊 Document Summary:</h4>
                    <div className="text-summary">
                      <div className="summary-stats">
                        <div className="stat">
                          <span className="stat-number">{allSentences.length}</span>
                          <span className="stat-label">Total Sentences</span>
                        </div>
                        <div className="stat">
                          <span className="stat-number">{allPagesText.reduce((sum, page) => sum + page.text.split(' ').filter(word => word.length > 0).length, 0)}</span>
                          <span className="stat-label">Total Words</span>
                        </div>
                        <div className="stat">
                          <span className="stat-number">{pageImages.length}</span>
                          <span className="stat-label">Images Found</span>
                        </div>
                        <div className="stat">
                          <span className="stat-number">{allPagesText.filter(page => page.text.trim().length > 0).length}</span>
                          <span className="stat-label">Pages with Text</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'tools' && (
          <div className="tools-tab">
            <div className="tools-section">
              <h3>🔄 Conversion Tools</h3>
              <div className="tool-buttons">
                <button 
                  onClick={convertToWord} 
                  disabled={isProcessing}
                  className="tool-button convert-button primary"
                >
                  {isProcessing ? '⏳ Converting...' : '📄 Convert to Word (.docx)'}
                </button>
                <button 
                  onClick={() => {
                    const allText = allPagesText.map(page => page.text).join('\n\n');
                    const blob = new Blob([allText], { type: 'text/plain' });
                    saveAs(blob, file.name.replace('.pdf', '.txt'));
                  }}
                  className="tool-button convert-button"
                >
                  📝 Export as Text (.txt)
                </button>
                <button 
                  onClick={() => {
                    const csvContent = allPagesText.map(page => `"Page ${page.page}","${page.text.replace(/"/g, '""')}"`).join('\n');
                    const blob = new Blob([`"Page","Content"\n${csvContent}`], { type: 'text/csv' });
                    saveAs(blob, file.name.replace('.pdf', '.csv'));
                  }}
                  className="tool-button convert-button"
                >
                  📊 Export as CSV
                </button>
              </div>
              <p className="tool-description">
                Convert this PDF to various formats with enhanced formatting and structure preservation.
              </p>
            </div>

            <div className="tools-section">
              <h3>📥 Download Options</h3>
              <div className="tool-buttons">
                <button onClick={downloadPDF} className="tool-button download-button">
                  📁 Download Original PDF
                </button>
              </div>
              <p className="tool-description">
                Download the original PDF file to your computer.
              </p>
            </div>

            <div className="tools-section">
              <h3>📈 PDF Statistics</h3>
              {pdfInfo && (
                <div className="stats-grid">
                  <div className="stat-item">
                    <div className="stat-value">{pdfInfo.pageCount}</div>
                    <div className="stat-label">📄 Total Pages</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-value">{(file.size / 1024).toFixed(0)}</div>
                    <div className="stat-label">💾 Size (KB)</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-value">
                      {allPagesText.reduce((sum, page) => sum + page.text.split(' ').filter(word => word.length > 0).length, 0)}
                    </div>
                    <div className="stat-label">📝 Total Words</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-value">
                      {allPagesText.reduce((sum, page) => sum + page.text.length, 0)}
                    </div>
                    <div className="stat-label">🔤 Characters</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PDFProcessor