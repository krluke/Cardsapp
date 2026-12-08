import { useAuth, UserProfile } from '@clerk/clerk-react'
import { LogIn, LogOut, User } from 'lucide-react'

const COPY = {
  ja: {
    guest_message: 'ログインするとアカウント情報を確認できます。',
    login: 'ログインする',
    username: 'ユーザー名',
    email: 'メールアドレス',
    logout: 'ログアウト',
    loading: '読み込み中...',
  },
  en: {
    guest_message: 'Log in to view your account information.',
    login: 'Log in',
    username: 'Username',
    email: 'Email',
    logout: 'Log out',
    loading: 'Loading...',
  },
}

export function AccountInfo({
  clerkAvailable = false,
  clerkLoaded = false,
  signedIn = false,
  user = null,
  lang = 'ja',
  onLogin,
  onLogout,
}) {
  const copy = COPY[lang] || COPY.ja

  if (clerkAvailable) {
    if (!clerkLoaded) {
      return <p className="account-info-note">{copy.loading}</p>
    }
    if (!signedIn) {
      return (
        <div className="account-info-card">
          <p>{copy.guest_message}</p>
          {onLogin && (
            <button type="button" className="primary-btn" onClick={onLogin}>
              <LogIn size={16} /> {copy.login}
            </button>
          )}
        </div>
      )
    }
    return (
      <div className="account-info-clerk">
        <UserProfile />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="account-info-card">
        <p>{copy.guest_message}</p>
        {onLogin && (
          <button type="button" className="primary-btn" onClick={onLogin}>
            <LogIn size={16} /> {copy.login}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="account-info-card">
      <div className="account-info-avatar" aria-hidden="true">
        <User size={28} />
      </div>
      <h3 className="account-info-name">{user.username}</h3>
      <dl className="account-info-list">
        <div className="account-info-row">
          <dt>{copy.username}</dt>
          <dd>{user.username}</dd>
        </div>
        <div className="account-info-row">
          <dt>{copy.email}</dt>
          <dd>{user.email}</dd>
        </div>
      </dl>
      {onLogout && (
        <button type="button" className="secondary-btn" onClick={onLogout}>
          <LogOut size={16} /> {copy.logout}
        </button>
      )}
    </div>
  )
}

export function ClerkAccountInfo(props) {
  const { isSignedIn, isLoaded } = useAuth()
  return (
    <AccountInfo
      {...props}
      clerkAvailable
      clerkLoaded={isLoaded}
      signedIn={isSignedIn}
    />
  )
}
