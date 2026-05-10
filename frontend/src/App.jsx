import { useState, useEffect, useRef } from 'react'
import ThreeScene from './components/ThreeScene'
import CinematicOverlay from './components/CinematicOverlay'
import Topbar from './components/Topbar'
import BottomNav from './components/BottomNav'
import { Toast, useToast } from './components/Toast'
import Dashboard from './pages/Dashboard'
import AlertsPage from './pages/Alerts'
import HistoryPage from './pages/History'
import SettingsPage from './pages/Settings'
import LoginPage from './pages/Login'
import StartupPage from './pages/Startup'
import OnboardingPage from './pages/Onboarding'
import { api } from './api'

export default function App() {
  const [page,        setPage]        = useState('dashboard')
  const [status,      setStatus]      = useState('Standby')
  const [authReady,   setAuthReady]   = useState(false)
  const [user,        setUser]        = useState(null)
  const [introOpen,   setIntroOpen]   = useState(true)
  const [soundOn,     setSoundOn]     = useState(true)
  const [alertCount,  setAlertCount]  = useState(0)
  const [isDetecting, setIsDetecting] = useState(false)
  const [authScreen,  setAuthScreen]  = useState('startup') // startup | onboarding | login
  const { msg, show, toast }          = useToast()

  useEffect(() => {
    if (!api.getToken()) {
      setAuthReady(true)
      return
    }
    api.me()
      .then(d => setUser(d.user))
      .catch(() => api.clearToken())
      .finally(() => setAuthReady(true))
  }, [])

  // expose to Dashboard
  useEffect(() => {
    window.__vg_detecting = (v) => {
      setIsDetecting(v)
      setStatus(v ? 'Analysing' : 'Standby')
    }
  }, [])

  function handleDetCount(n) {
    setAlertCount(n)
  }

  function handleNavChange(p) {
    setPage(p)
    if (p === 'alerts' || p === 'history') setAlertCount(0)
  }

  async function handleLogin(creds) {
    const res = await api.login(creds)
    setUser(res.user)
    setIntroOpen(true)
  }

  async function handleRegister(creds) {
    const res = await api.register(creds)
    setUser(res.user)
    setIntroOpen(true)
  }

  async function handleLogout() {
    await api.logout()
    setUser(null)
    setPage('dashboard')
    setIntroOpen(true)
    setStatus('Standby')
    setAlertCount(0)
    setIsDetecting(false)
  }

  if (!authReady) {
    return <div className="auth-loading">Loading...</div>
  }

  if (!user) {
    return (
      <>
        {authScreen === 'startup' && (
          <StartupPage
            onGetStarted={() => setAuthScreen('onboarding')}
            onSignIn={() => setAuthScreen('login')}
          />
        )}
        {authScreen === 'onboarding' && (
          <OnboardingPage onFinish={() => setAuthScreen('startup')} />
        )}
        {authScreen === 'login' && (
          <LoginPage onLogin={handleLogin} onRegister={handleRegister} />
        )}
      </>
    )
  }

  return (
    <>
      <CinematicOverlay
        visible={introOpen}
        isDetecting={isDetecting}
        onEnter={() => setIntroOpen(false)}
      />

      <div className={`app-shell ${introOpen ? 'intro-blur' : ''}`}>
        <Topbar
          user={user}
          status={status}
          soundOn={soundOn}
          onLogout={handleLogout}
          onToggleSound={() => {
            setSoundOn(p => !p)
            toast(soundOn ? 'Sound off' : 'Sound on')
          }}
        />

        {page === 'dashboard' && (
          <Dashboard
            onDetCountChange={handleDetCount}
            toast={toast}
            soundOn={soundOn}
          />
        )}
        {page === 'alerts'   && <AlertsPage  toast={toast} />}
        {page === 'history'  && <HistoryPage toast={toast} />}
        {page === 'settings' && <SettingsPage toast={toast} onLogout={handleLogout} />}

        <BottomNav
          page={page}
          onChange={handleNavChange}
          alertCount={alertCount}
        />
      </div>

      <Toast msg={msg} show={show} />
    </>
  )
}
