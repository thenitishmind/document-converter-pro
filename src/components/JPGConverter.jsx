import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { saveAs } from 'file-saver'
import './JPGConverter.css'

function JPGConverter() {
  const location = useLocation()
  const navigate = useNavigate()
  const [file] = useState(location.state?.file || null)
  const [imageUrl, setImageUrl] = useState('')
  const [quality, setQuality] = useState(0.8)
  const [targetSize, setTargetSize] = useState(100)
  const [outputFormat, setOutputFormat] = useState('jpeg')
  const [isProcessing, setIsProcessing] = useState(false)
  const [processedImage, setProcessedImage] = useState(null)
  const [imageInfo, setImageInfo] = useState({})
  const canvasRef = useRef(null)

  const loadImage = useCallback(() => {
    if (!file) return
    
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    
    const img = new Image()
    img.onload = () => {
      setImageInfo({
        width: img.width,
        height: img.height,
        size: (file.size / 1024).toFixed(2)
      })
    }
    img.src = url
  }, [file])

  useEffect(() => {
    if (!file) {
      navigate('/')
      return
    }
    loadImage()
  }, [file, navigate, loadImage])

  const processImage = async () => {
    if (!file) return
    
    setIsProcessing(true)
    
    try {
      const img = new Image()
      img.onload = () => {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        
        canvas.width = img.width
        canvas.height = img.height
        
        ctx.drawImage(img, 0, 0)
        
        canvas.toBlob(
          (blob) => {
            setProcessedImage(blob)
            setIsProcessing(false)
          },
          `image/${outputFormat}`,
          quality
        )
      }
      
      img.src = imageUrl
    } catch (error) {
      console.error('Error processing image:', error)
      alert('Error processing image')
      setIsProcessing(false)
    }
  }

  const resizeToTargetSize = async () => {
    if (!file) return
    
    setIsProcessing(true)
    
    try {
      let currentQuality = quality
      let attempts = 0
      const maxAttempts = 10
      
      const processWithQuality = (qual) => {
        return new Promise((resolve) => {
          const img = new Image()
          img.onload = () => {
            const canvas = canvasRef.current
            const ctx = canvas.getContext('2d')
            
            canvas.width = img.width
            canvas.height = img.height
            
            ctx.drawImage(img, 0, 0)
            
            canvas.toBlob(
              (blob) => {
                resolve(blob)
              },
              `image/${outputFormat}`,
              qual
            )
          }
          img.src = imageUrl
        })
      }
      
      while (attempts < maxAttempts) {
        const blob = await processWithQuality(currentQuality)
        const sizeInKB = blob.size / 1024
        
        if (Math.abs(sizeInKB - targetSize) <= targetSize * 0.1) {
          setProcessedImage(blob)
          setQuality(currentQuality)
          break
        }
        
        if (sizeInKB > targetSize) {
          currentQuality -= 0.1
        } else {
          currentQuality += 0.05
        }
        
        currentQuality = Math.max(0.1, Math.min(1, currentQuality))
        attempts++
        
        if (attempts === maxAttempts) {
          setProcessedImage(blob)
          setQuality(currentQuality)
        }
      }
      
      setIsProcessing(false)
    } catch (error) {
      console.error('Error resizing image:', error)
      alert('Error resizing image')
      setIsProcessing(false)
    }
  }

  const downloadProcessed = () => {
    if (processedImage) {
      const fileName = file.name.replace(/\.[^/.]+$/, `.${outputFormat}`)
      saveAs(processedImage, fileName)
    }
  }

  const downloadOriginal = () => {
    const blob = new Blob([file], { type: file.type })
    saveAs(blob, file.name)
  }

  const resetImage = () => {
    setProcessedImage(null)
    setQuality(0.8)
    setTargetSize(100)
    setOutputFormat('jpeg')
  }

  if (!file) {
    return <div>No file selected</div>
  }

  return (
    <div className="jpg-converter">
      <header className="processor-header">
        <button onClick={() => navigate('/')} className="back-button">← Back</button>
        <h1>Image Converter</h1>
        <p>File: {file.name}</p>
      </header>

      <div className="processor-content">
        <div className="sidebar">
          <div className="controls">
            <h3>Conversion Settings</h3>
            
            <div className="control-group">
              <label>Output Format:</label>
              <select
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
              >
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
              </select>
            </div>

            <div className="control-group">
              <label>Quality: {Math.round(quality * 100)}%</label>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.1"
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
              />
            </div>

            <div className="control-group">
              <label>Target Size (KB):</label>
              <input
                type="number"
                value={targetSize}
                onChange={(e) => setTargetSize(parseInt(e.target.value))}
                min="10"
                max="5000"
              />
            </div>
          </div>

          <div className="actions">
            <button 
              onClick={processImage}
              disabled={isProcessing}
              className="action-button process"
            >
              {isProcessing ? 'Processing...' : 'Process Image'}
            </button>

            <button 
              onClick={resizeToTargetSize}
              disabled={isProcessing}
              className="action-button resize"
            >
              {isProcessing ? 'Resizing...' : 'Resize to Target'}
            </button>

            <button 
              onClick={downloadProcessed}
              disabled={!processedImage}
              className="action-button download"
            >
              Download Processed
            </button>

            <button 
              onClick={downloadOriginal}
              className="action-button original"
            >
              Download Original
            </button>

            <button 
              onClick={resetImage}
              className="action-button reset"
            >
              Reset Settings
            </button>
          </div>

          <div className="image-info">
            <h3>Image Information</h3>
            <div className="info-item">
              <strong>Original Size:</strong> {imageInfo.size} KB
            </div>
            <div className="info-item">
              <strong>Dimensions:</strong> {imageInfo.width} × {imageInfo.height}
            </div>
            <div className="info-item">
              <strong>Type:</strong> {file.type}
            </div>
            {processedImage && (
              <div className="info-item">
                <strong>Processed Size:</strong> {(processedImage.size / 1024).toFixed(2)} KB
              </div>
            )}
          </div>
        </div>

        <div className="main-content">
          <div className="image-viewer">
            <div className="image-container">
              <h3>Original Image</h3>
              <img src={imageUrl} alt="Original" className="preview-image" />
            </div>

            {processedImage && (
              <div className="image-container">
                <h3>Processed Image</h3>
                <img 
                  src={URL.createObjectURL(processedImage)} 
                  alt="Processed" 
                  className="preview-image" 
                />
                <p className="size-info">
                  Size: {(processedImage.size / 1024).toFixed(2)} KB
                  {outputFormat && ` • Format: ${outputFormat.toUpperCase()}`}
                  {` • Quality: ${Math.round(quality * 100)}%`}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  )
}

export default JPGConverter