import { SignIn } from '@clerk/clerk-react'
import './LoginPage.css'
import websiteLogo from '../assets/website-logo.svg'

function LoginPage() {
  return (
    <div className="login-page">
      {/* Left Panel - Branding */}
      <div className="login-left-panel">
        <div className="brand-section">
          <div className="brand-logo">
            <img src={websiteLogo} alt="Document Converter Pro" className="brand-logo-img" />
          </div>
          <h1 className="brand-title">Document Converter Pro</h1>
          <p className="brand-subtitle">Transform your documents with professional precision</p>
          
        </div>
        
        <div className="decorative-elements">
          <div className="floating-shape shape-1"></div>
          <div className="floating-shape shape-2"></div>
          <div className="floating-shape shape-3"></div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="login-right-panel">
        <div className="login-form-container">
          <div className="login-header">
            <h2>Welcome to Document Converter Pro</h2>
          </div>

          <div className="login-form-wrapper">
            <SignIn
              redirectUrl="/"
              appearance={{
                elements: {
                  formButtonPrimary: 'professional-login-button',
                  card: 'professional-login-card',
                  headerTitle: 'professional-login-title',
                  headerSubtitle: 'professional-login-subtitle',
                  footerAction: 'hide-signup-footer',
                  formFieldInput: 'professional-input',
                  formFieldLabel: 'professional-label'
                },
                layout: {
                  showOptionalFields: false
                }
              }}
            />
          </div>

          <div className="login-footer">
            <div className="security-badge">
              <div className="security-icon">🔒</div>
              <span>Enterprise-grade security powered by Clerk</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
