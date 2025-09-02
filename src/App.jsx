import { Routes, Route } from 'react-router-dom'
import { SignedIn, SignedOut } from '@clerk/clerk-react'
import './App.css'
import LoginPage from './components/LoginPage'
import HomePage from './components/HomePage'
import PDFProcessor from './components/PDFProcessor'
import WordProcessor from './components/WordProcessor'
import JPGConverter from './components/JPGConverter'

function App() {
  return (
    <div className="app">
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes */}
        <Route path="/" element={
          <>
            <SignedOut>
              <LoginPage />
            </SignedOut>
            <SignedIn>
              <HomePage />
            </SignedIn>
          </>
        } />
        <Route path="/pdf-processor" element={
          <>
            <SignedOut>
              <LoginPage />
            </SignedOut>
            <SignedIn>
              <PDFProcessor />
            </SignedIn>
          </>
        } />
        <Route path="/word-processor" element={
          <>
            <SignedOut>
              <LoginPage />
            </SignedOut>
            <SignedIn>
              <WordProcessor />
            </SignedIn>
          </>
        } />
        <Route path="/jpg-converter" element={
          <>
            <SignedOut>
              <LoginPage />
            </SignedOut>
            <SignedIn>
              <JPGConverter />
            </SignedIn>
          </>
        } />
      </Routes>
    </div>
  )
}

export default App
