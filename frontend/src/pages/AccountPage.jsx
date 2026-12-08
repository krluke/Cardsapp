import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { AccountInfo, ClerkAccountInfo } from '../components/AccountInfo'
import './AccountPage.css'

export default function AccountPage({ clerkAvailable = false }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('session:v1') || '{}').user || null
    } catch {
      return null
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', localStorage.getItem('app-theme') || 'light')
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('session:v1')
    setUser(null)
    navigate('/home')
  }

  return (
    <div className="account-page">
      <header className="account-header">
        <button className="back-btn" onClick={() => navigate('/home')}>
          <ArrowLeft size={20} /> Back
        </button>
      </header>
      <main className="account-main">
        {clerkAvailable ? (
          <ClerkAccountInfo user={user} onLogin={() => navigate('/')} onLogout={handleLogout} />
        ) : (
          <AccountInfo user={user} onLogin={() => navigate('/')} onLogout={handleLogout} />
        )}
      </main>
    </div>
  )
}
