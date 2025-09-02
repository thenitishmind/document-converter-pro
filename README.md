# 🚀 Document Converter Pro

<div align="center">

![Document Converter Pro](https://img.shields.io/badge/Document_Converter_Pro-v1.0.0-blue.svg)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB.svg)
![Vite](https://img.shields.io/badge/Vite-5.0.0-646CFF.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)

**A powerful, modern document processing application built with React and Vite that allows users to convert, edit, and process PDF, Word, and image files with ease.**

[Features](#-features) • [Installation](#-installation) • [Usage](#-usage) • [Components](#-components) • [Workflow](#-workflow) • [Contributing](#-contributing)

</div>

---

## 🌟 Features

### 📄 **PDF Processing Suite**
- **PDF to Word Conversion**: Convert PDFs to editable Word documents with enhanced formatting
- **Text Extraction**: Extract and edit text content from PDF pages
- **Font Customization**: Change fonts, sizes, and text formatting
- **Document Information**: View comprehensive PDF metadata and properties
- **Multi-view Support**: Single page, continuous, and grid view modes
- **Zoom Controls**: Advanced zoom in/out with precise scaling
- **Page Navigation**: Navigate through multi-page documents seamlessly

### 📝 **Word Processing Tools**
- **Word to PDF**: Convert DOCX/DOC files to professional PDF format
- **Word to CSV**: Export Word content to CSV for data analysis
- **Document Preview**: Rich HTML preview of Word documents
- **Text Statistics**: Word count, character count, and document metrics
- **Metadata Display**: File size, type, and content analysis

### 🖼️ **Advanced Image Converter**
- **Format Conversion**: Convert between JPEG, PNG, WebP formats
- **Quality Control**: Adjustable compression with real-time preview
- **Size Optimization**: Target specific file sizes in KB
- **Batch Processing**: Process multiple images efficiently
- **Dimension Analysis**: Display original and processed image dimensions
- **Quality Comparison**: Side-by-side original vs processed comparison

### 🔐 **Security & Authentication**
- **Clerk Authentication**: Secure login/signup system
- **Protected Routes**: Route-level authentication protection
- **User Management**: Profile management and session handling
- **Social Login**: Support for multiple authentication providers

### 🎨 **Modern UI/UX**
- **Drag & Drop Interface**: Intuitive file upload experience
- **Responsive Design**: Mobile-first, fully responsive layout
- **Dark Mode Support**: Eye-friendly dark theme
- **Progressive Loading**: Smooth loading states and transitions
- **Modern Glassmorphism**: Beautiful backdrop blur effects

---

## 🛠️ Installation

### Prerequisites
- **Node.js** (v16.0.0 or higher)
- **npm** or **yarn** package manager
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/document-converter-pro.git
   cd document-converter-pro
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key_here
   ```

4. **Configure Clerk Authentication**
   
   a. Sign up at [Clerk.com](https://clerk.com)
   
   b. Create a new application
   
   c. Copy your publishable key from the dashboard
   
   d. Update the `.env` file with your key

5. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

6. **Open your browser**
   
   Navigate to `http://localhost:5173` to access the Document Converter Pro application

---

## 🎯 Usage

### Getting Started
1. **Login/Signup**: Access the application with secure authentication
2. **Upload Files**: Drag & drop or click to browse files
3. **Select Tool**: Choose PDF, Word, or Image processing
4. **Process**: Use various conversion and editing tools
5. **Download**: Get your processed files instantly

### Supported File Formats

#### Input Formats
- **PDF**: `.pdf`
- **Word**: `.docx`, `.doc`
- **Images**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.webp`

#### Output Formats
- **PDF**: High-quality PDF generation
- **Word**: `.docx` with preserved formatting
- **CSV**: Structured data export
- **Images**: `.jpg`, `.png`, `.webp`
- **Text**: `.txt` plain text export

---

## 🏗️ Project Structure

```
document-converter-pro/
├── 📁 public/                     # Static assets
│   ├── 📁 pdf/                   # PDF.js worker files
│   │   └── pdf.worker.min.js
│   └── website-logo.svg
├── 📁 src/                       # Source code
│   ├── 📁 components/            # React components
│   │   ├── 🖼️ HomePage.jsx        # Main dashboard & file upload
│   │   ├── 🔐 LoginPage.jsx       # Authentication interface
│   │   ├── 📄 PDFProcessor.jsx    # PDF processing tools
│   │   ├── 📝 WordProcessor.jsx   # Word document tools
│   │   ├── 🖼️ JPGConverter.jsx    # Image conversion tools
│   │   ├── 🎨 HomePage.css        # Home page styles
│   │   ├── 🎨 LoginPage.css       # Login page styles
│   │   ├── 🎨 PDFProcessor.css    # PDF processor styles
│   │   ├── 🎨 WordProcessor.css   # Word processor styles
│   │   └── 🎨 JPGConverter.css    # Image converter styles
│   ├── 📁 assets/                # Static resources
│   │   └── website-logo.svg      # Application logo
│   ├── 🚦 App.jsx                # Main application & routing
│   ├── 🚀 main.jsx               # Application entry point
│   ├── 🎨 App.css                # Global application styles
│   └── 🎨 index.css              # Base CSS styles
├── 📄 package.json               # Dependencies & scripts
├── ⚡ vite.config.js             # Vite configuration
├── 🔧 .env                       # Environment variables
└── 📖 README.md                  # Project documentation
```

---

## 🧩 Components Architecture

### Core Components

#### 🏠 **HomePage.jsx**
**Main dashboard and file upload interface**
- **Purpose**: Central hub for file uploads and feature navigation
- **Features**:
  - Drag & drop file upload zone
  - File type detection and routing
  - Feature showcase cards
  - User authentication state management
- **Key Functions**:
  - `handleDrag()` - Drag & drop event handling
  - `handleFile()` - File type detection and routing
  - `handleFileInput()` - Manual file selection

```jsx
// Core functionality
const handleFile = (file) => {
  const fileType = file.type
  const fileName = file.name.toLowerCase()
  
  if (fileType === 'application/pdf') {
    navigate('/pdf-processor', { state: { file } })
  } else if (fileType.includes('wordprocessingml')) {
    navigate('/word-processor', { state: { file } })
  } else if (fileType.startsWith('image/')) {
    navigate('/jpg-converter', { state: { file } })
  }
}
```

#### 🔐 **LoginPage.jsx**
**Authentication interface with modern design**
- **Purpose**: Secure user authentication using Clerk
- **Features**:
  - Glassmorphism design with backdrop blur
  - Animated background gradients
  - Responsive layout for all devices
  - Social login integration
- **Clerk Integration**:
  - `SignIn` component with custom styling
  - Redirect handling after authentication
  - Custom appearance configuration

#### 📄 **PDFProcessor.jsx**
**Comprehensive PDF processing suite**
- **Purpose**: Advanced PDF viewing, editing, and conversion
- **Features**:
  - Multi-view modes (single, continuous, grid)
  - Text extraction and editing capabilities
  - PDF to Word conversion with formatting
  - Document metadata analysis
  - Page-by-page text extraction
  - Image extraction from PDF pages

**Key Functions**:
```jsx
// PDF text extraction
const extractPageText = async (pageNum) => {
  const fileBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: fileBuffer }).promise
  const page = await pdf.getPage(pageNum)
  const textContent = await page.getTextContent()
  
  // Process and format text content
  const textItems = textContent.items
    .filter(item => item.str.trim().length > 0)
    .sort((a, b) => {
      const yDiff = Math.abs(b.transform[5] - a.transform[5])
      return yDiff < 5 ? a.transform[4] - b.transform[4] : b.transform[5] - a.transform[5]
    })
  
  return textItems.map(item => item.str).join(' ')
}
```

#### 📝 **WordProcessor.jsx**
**Word document processing and conversion**
- **Purpose**: Process DOCX/DOC files with conversion capabilities
- **Features**:
  - Word to PDF conversion using jsPDF
  - Word to CSV export functionality
  - HTML preview with rich formatting
  - Document statistics and metadata
  - Text content analysis

**Key Functions**:
```jsx
// Word document loading
const loadWordDocument = async () => {
  const arrayBuffer = await file.arrayBuffer()
  
  // Convert to HTML for preview
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer })
  setHtmlContent(htmlResult.value)
  
  // Extract raw text for processing
  const textResult = await mammoth.extractRawText({ arrayBuffer })
  setDocumentContent(textResult.value)
}
```

#### 🖼️ **JPGConverter.jsx**
**Advanced image processing and conversion**
- **Purpose**: Image format conversion with quality control
- **Features**:
  - Multi-format support (JPEG, PNG, WebP)
  - Quality adjustment with real-time preview
  - Target file size optimization
  - Dimension analysis and display
  - Before/after comparison view

**Key Functions**:
```jsx
// Intelligent size targeting
const resizeToTargetSize = async () => {
  let currentQuality = quality
  let attempts = 0
  const maxAttempts = 10
  
  while (attempts < maxAttempts) {
    const blob = await processWithQuality(currentQuality)
    const sizeInKB = blob.size / 1024
    
    if (Math.abs(sizeInKB - targetSize) <= targetSize * 0.1) {
      setProcessedImage(blob)
      break
    }
    
    // Adjust quality based on current size
    if (sizeInKB > targetSize) {
      currentQuality -= 0.1
    } else {
      currentQuality += 0.05
    }
    
    attempts++
  }
}
```

---

## 🔄 Application Workflow

### User Authentication Flow
```mermaid
graph TD
    A[User Visits App] --> B{Authenticated?}
    B -->|No| C[Show Login Page]
    B -->|Yes| D[Show Homepage]
    C --> E[User Login/Signup]
    E --> F[Clerk Authentication]
    F --> G[Redirect to Homepage]
    G --> D
```

### File Processing Workflow
```mermaid
graph TD
    A[Homepage] --> B[User Uploads File]
    B --> C{File Type Detection}
    C -->|PDF| D[PDF Processor]
    C -->|Word| E[Word Processor]
    C -->|Image| F[Image Converter]
    D --> G[PDF Operations]
    E --> H[Word Operations]
    F --> I[Image Operations]
    G --> J[Download Result]
    H --> J
    I --> J
    J --> K[Process Complete]
```

### PDF Processing Flow
```mermaid
graph TD
    A[Upload PDF] --> B[PDF.js Loading]
    B --> C[Document Analysis]
    C --> D[Extract Metadata]
    C --> E[Extract Text]
    C --> F[Extract Images]
    D --> G[Display Info Tab]
    E --> H[Display Text Tab]
    F --> I[Display Images]
    H --> J{User Action}
    J -->|Edit Text| K[Text Editor]
    J -->|Convert| L[Word Export]
    K --> L
    L --> M[Download File]
```

---

## 🛡️ Security Features

### Authentication Security
- **Clerk Integration**: Enterprise-grade authentication
- **JWT Tokens**: Secure session management
- **Route Protection**: Component-level access control
- **Environment Variables**: Secure API key management

### File Processing Security
- **Client-side Processing**: Files never leave user's browser
- **Memory Management**: Automatic cleanup of blob URLs
- **Type Validation**: Strict file type checking
- **Error Handling**: Comprehensive error boundaries

---

## 📦 Dependencies & Technologies

### Core Technologies
```json
{
  "react": "^19.1.1",                    // UI Framework
  "react-dom": "^19.1.1",               // DOM Rendering
  "react-router-dom": "^6.8.0",         // Client-side Routing
  "@clerk/clerk-react": "^5.40.0",      // Authentication
  "vite": "^5.0.0"                      // Build Tool
}
```

### Document Processing Libraries
```json
{
  "react-pdf": "^10.0.1",               // PDF Rendering
  "pdf-lib": "^1.17.1",                 // PDF Manipulation
  "mammoth": "^1.10.0",                 // Word Processing
  "docxtemplater": "^3.65.2",           // DOCX Templates
  "jspdf": "^3.0.1",                    // PDF Generation
  "html2canvas": "^1.4.1",              // Canvas Rendering
  "file-saver": "^2.0.5"                // File Downloads
}
```

### Utility Libraries
```json
{
  "jszip": "^3.10.1",                   // ZIP Archive Handling
  "pizzip": "^3.2.0"                    // ZIP Processing
}
```

---

## 🚀 Performance Optimizations

### Loading Performance
- **Code Splitting**: Lazy loading of components
- **Bundle Optimization**: Vite's optimized bundling
- **Asset Optimization**: Efficient static asset handling
- **Memory Management**: Proper cleanup of blob URLs

### Processing Performance
- **Worker Threads**: PDF.js worker for background processing
- **Streaming**: Efficient file reading with streams
- **Caching**: Browser caching for repeated operations
- **Progressive Loading**: Incremental content loading

---

## 📱 Responsive Design

### Breakpoints
- **Mobile**: `< 480px` - Optimized for smartphones
- **Tablet**: `480px - 768px` - Touch-friendly interface
- **Desktop**: `> 768px` - Full-featured experience

### Design Principles
- **Mobile-First**: Progressive enhancement approach
- **Touch-Friendly**: Large touch targets and gestures
- **Accessible**: WCAG 2.1 compliance
- **Performance**: Optimized for all device types

---

## 🧪 Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build

# Code Quality
npm run lint         # Run ESLint
npm run format       # Format code with Prettier

# Testing (if configured)
npm run test         # Run test suite
npm run test:watch   # Run tests in watch mode
```

---

## 🌐 Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Fully Supported |
| Firefox | 88+ | ✅ Fully Supported |
| Safari | 14+ | ✅ Fully Supported |
| Edge | 90+ | ✅ Fully Supported |

---

## 🔧 Configuration

### Environment Variables
```env
# Clerk Authentication
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here

# Optional: Custom API endpoints
VITE_API_BASE_URL=https://your-api.com

# Optional: Analytics
VITE_ANALYTICS_ID=your_analytics_id
```

### Vite Configuration
```javascript
// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['react-pdf', 'pdfjs-dist/build/pdf.worker.entry']
  }
})
```

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

### Getting Started
1. **Fork** the repository
2. **Clone** your fork locally
3. **Create** a feature branch
4. **Make** your changes
5. **Test** thoroughly
6. **Submit** a pull request

### Development Guidelines
- Follow React best practices
- Write clean, commented code
- Ensure responsive design
- Test across multiple browsers
- Update documentation as needed

### Code Style
```javascript
// Use modern JavaScript features
const processFile = async (file) => {
  try {
    const result = await processDocument(file)
    return result
  } catch (error) {
    console.error('Processing failed:', error)
    throw error
  }
}

// Prefer functional components with hooks
const MyComponent = ({ prop1, prop2 }) => {
  const [state, setState] = useState(initialValue)
  
  useEffect(() => {
    // Effect logic here
  }, [dependencies])
  
  return <div>{/* Component JSX */}</div>
}
```

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 🆘 Support & FAQ

### Common Issues

**Q: PDF files won't load**
A: Ensure PDF.js worker is properly configured and the file is not corrupted.

**Q: Clerk authentication not working**
A: Verify your `VITE_CLERK_PUBLISHABLE_KEY` is correctly set in the `.env` file.

**Q: File uploads failing**
A: Check file size limits and supported file types in the browser console.

### Getting Help
- 📧 **Email**: support@documentconverterpro.com
- 🐛 **Issues**: [GitHub Issues](https://github.com/your-username/document-converter-pro/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/your-username/document-converter-pro/discussions)

---

## 🎯 Roadmap

### Upcoming Features
- [ ] **Batch Processing**: Process multiple files simultaneously
- [ ] **Cloud Storage**: Integration with Google Drive, Dropbox
- [ ] **OCR Support**: Extract text from scanned PDFs
- [ ] **Advanced Editing**: Rich text editing capabilities
- [ ] **Templates**: Pre-built document templates
- [ ] **API Access**: REST API for programmatic access

### Version History
- **v1.0.0** - Initial release with core features
- **v0.9.0** - Beta release with authentication
- **v0.8.0** - Alpha release with basic conversion

---

<div align="center">

**Made with ❤️ by the Document Converter Pro Team**

[![GitHub stars](https://img.shields.io/github/stars/your-username/document-converter-pro?style=social)](https://github.com/your-username/document-converter-pro)
[![GitHub forks](https://img.shields.io/github/forks/your-username/document-converter-pro?style=social)](https://github.com/your-username/document-converter-pro/fork)
[![GitHub issues](https://img.shields.io/github/issues/your-username/document-converter-pro)](https://github.com/your-username/document-converter-pro/issues)

</div>