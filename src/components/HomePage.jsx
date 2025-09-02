import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from '@clerk/clerk-react'
import './HomePage.css'
import websiteLogo from '../assets/website-logo.svg'

function HomePage() {
  const [dragActive, setDragActive] = useState(false)
  const navigate = useNavigate()

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const files = e.dataTransfer.files
    if (files && files[0]) {
      handleFile(files[0])
    }
  }

  const handleFileInput = (e) => {
    const file = e.target.files[0]
    if (file) {
      handleFile(file)
    }
  }

  const handleFile = async (file) => {
    const fileType = file.type
    const fileName = file.name.toLowerCase()

    // Basic file validation
    const maxSize = 50 * 1024 * 1024; // 50MB limit
    if (file.size > maxSize) {
      alert(`File too large! Maximum size is ${maxSize / (1024 * 1024)}MB, but your file is ${(file.size / (1024 * 1024)).toFixed(2)}MB. Please choose a smaller file.`)
      return
    }

    if (file.size === 0) {
      alert('The file appears to be empty. Please choose a valid file.')
      return
    }

    if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
      // Additional PDF validation
      try {
        const chunk = file.slice(0, 1024)
        const arrayBuffer = await chunk.arrayBuffer()
        const uint8Array = new Uint8Array(arrayBuffer)
        const header = String.fromCharCode(...uint8Array.slice(0, 4))
        
        if (header !== '%PDF') {
          alert('This file does not appear to be a valid PDF. Please check the file and try again.')
          return
        }
        
        navigate('/pdf-processor', { state: { file } })
      } catch (error) {
        console.error('Error validating PDF:', error)
        alert('Error reading the PDF file. Please try again or choose a different file.')
      }
    } else if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || fileName.endsWith('.docx')) {
      navigate('/word-processor', { state: { file } })
    } else if (fileType.startsWith('image/') || fileName.match(/\.(jpg|jpeg|png|gif|bmp)$/)) {
      navigate('/jpg-converter', { state: { file } })
    } else {
      alert(`Unsupported file type: ${fileType || 'unknown'}\n\nSupported formats:\n• PDF files (.pdf)\n• Word documents (.docx)\n• Image files (.jpg, .jpeg, .png, .gif, .bmp)\n\nPlease choose a supported file type.`)
    }
  }

  return (
    <div className="homepage">
      <header className="header">
        <div className="header-top">
          <img src={websiteLogo} alt="Document Converter Pro" className="website-logo" />
          <div className="auth-buttons">
            <SignedOut>
              <SignInButton className="sign-in-button" />
              <SignUpButton className="sign-up-button" />
            </SignedOut>
            <SignedIn>
              <UserButton />
            </SignedIn>
          </div>
        </div>
        <p>Convert, edit, and process your documents with ease</p>
      </header>

      <div className="main-content">
        <div 
          className={`upload-area ${dragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="upload-icon">📁</div>
          <h2>Drop your files here</h2>
          <p>or click to browse</p>
          <input
            type="file"
            accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.gif,.bmp"
            onChange={handleFileInput}
            className="file-input"
          />
        </div>

        <div className="features">
          <div className="feature-card">
            <div className="feature-icon">📄</div>
            <h3>PDF Tools</h3>
            <p>Convert PDF to Word, edit text, change fonts, and more</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📝</div>
            <h3>Word Processing</h3>
            <p>Convert Word to PDF or CSV format</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🖼️</div>
            <h3>Image Converter</h3>
            <p>Convert and resize images, adjust file size in KB</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HomePage