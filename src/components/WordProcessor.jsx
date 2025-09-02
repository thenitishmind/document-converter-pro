import { useState, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import mammoth from 'mammoth'
import jsPDF from 'jspdf'
import { saveAs } from 'file-saver'
import './WordProcessor.css'

function WordProcessor() {
  const location = useLocation()
  const navigate = useNavigate()
  const [file] = useState(location.state?.file || null)
  const [documentContent, setDocumentContent] = useState('')
  const [htmlContent, setHtmlContent] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const loadWordDocument = useCallback(async () => {
    try {
      setIsProcessing(true)
      const arrayBuffer = await file.arrayBuffer()
      
      const result = await mammoth.convertToHtml({ arrayBuffer })
      setHtmlContent(result.value)
      
      const textResult = await mammoth.extractRawText({ arrayBuffer })
      setDocumentContent(textResult.value)
      
      setIsProcessing(false)
    } catch (error) {
      console.error('Error loading Word document:', error)
      alert('Error loading Word document')
      setIsProcessing(false)
    }
  }, [file])

  useEffect(() => {
    if (!file) {
      navigate('/')
      return
    }
    loadWordDocument()
  }, [file, navigate, loadWordDocument])

  const convertToPDF = async () => {
    try {
      setIsProcessing(true)
      
      const doc = new jsPDF()
      
      const lines = documentContent.split('\n')
      let yPosition = 20
      
      lines.forEach((line) => {
        if (yPosition > 270) {
          doc.addPage()
          yPosition = 20
        }
        
        const wrappedLines = doc.splitTextToSize(line || ' ', 170)
        wrappedLines.forEach((wrappedLine) => {
          doc.text(wrappedLine, 20, yPosition)
          yPosition += 7
        })
      })
      
      const pdfBlob = doc.output('blob')
      const fileName = file.name.replace(/\.(docx|doc)$/, '.pdf')
      saveAs(pdfBlob, fileName)
      
      setIsProcessing(false)
      alert('Word document converted to PDF successfully!')
    } catch (error) {
      console.error('Error converting to PDF:', error)
      alert('Error converting Word to PDF')
      setIsProcessing(false)
    }
  }

  const convertToCSV = async () => {
    try {
      setIsProcessing(true)
      
      const lines = documentContent.split('\n').filter(line => line.trim())
      
      const csvContent = lines.map(line => {
        const escapedLine = line.replace(/"/g, '""')
        return `"${escapedLine}"`
      }).join('\n')
      
      const csvHeader = '"Content"\n'
      const finalCSV = csvHeader + csvContent
      
      const blob = new Blob([finalCSV], { type: 'text/csv;charset=utf-8;' })
      const fileName = file.name.replace(/\.(docx|doc)$/, '.csv')
      saveAs(blob, fileName)
      
      setIsProcessing(false)
      alert('Word document converted to CSV successfully!')
    } catch (error) {
      console.error('Error converting to CSV:', error)
      alert('Error converting Word to CSV')
      setIsProcessing(false)
    }
  }

  const downloadOriginal = () => {
    const blob = new Blob([file], { type: file.type })
    saveAs(blob, file.name)
  }

  if (!file) {
    return <div>No file selected</div>
  }

  return (
    <div className="word-processor">
      <header className="processor-header">
        <button onClick={() => navigate('/')} className="back-button">← Back</button>
        <h1>Word Processor</h1>
        <p>File: {file.name}</p>
      </header>

      <div className="processor-content">
        <div className="sidebar">
          <div className="actions">
            <h3>Convert To</h3>
            <button 
              onClick={convertToPDF} 
              disabled={isProcessing}
              className="action-button pdf"
            >
              {isProcessing ? 'Converting...' : 'Convert to PDF'}
            </button>
            <button 
              onClick={convertToCSV}
              disabled={isProcessing}
              className="action-button csv"
            >
              {isProcessing ? 'Converting...' : 'Convert to CSV'}
            </button>
            <button 
              onClick={downloadOriginal}
              disabled={isProcessing}
              className="action-button download"
            >
              Download Original
            </button>
          </div>

          <div className="document-info">
            <h3>Document Info</h3>
            <div className="info-item">
              <strong>File Size:</strong> {(file.size / 1024).toFixed(2)} KB
            </div>
            <div className="info-item">
              <strong>Type:</strong> {file.type || 'Word Document'}
            </div>
            <div className="info-item">
              <strong>Characters:</strong> {documentContent.length.toLocaleString()}
            </div>
            <div className="info-item">
              <strong>Words:</strong> {documentContent.split(/\s+/).filter(word => word.length > 0).length.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="main-content">
          <div className="document-viewer">
            <div className="viewer-header">
              <h3>Document Preview</h3>
              {isProcessing && <div className="loading">Loading...</div>}
            </div>
            
            <div className="document-display">
              {htmlContent ? (
                <div 
                  className="html-content"
                  dangerouslySetInnerHTML={{ __html: htmlContent }}
                />
              ) : (
                <div className="text-content">
                  <pre>{documentContent}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WordProcessor