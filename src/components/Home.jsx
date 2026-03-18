import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'

function generateRoomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export default function Home() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [mode, setMode] = useState(null) // null | 'create' | 'join'
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const createGame = async () => {
    if (!name.trim()) return
    setLoading(true)
    const roomId = generateRoomId()
    await setDoc(doc(db, 'games', roomId), {
      pile: 21,
      currentPlayer: 1,
      player1: name.trim(),
      player2: null,
      status: 'waiting',
      winner: null,
      createdAt: serverTimestamp(),
    })
    localStorage.setItem(`nim-${roomId}`, '1')
    navigate(`/game/${roomId}`)
  }

  const joinGame = async () => {
    if (!name.trim() || !roomCode.trim()) return
    setLoading(true)
    setError('')
    const roomId = roomCode.trim().toUpperCase()
    const snap = await getDoc(doc(db, 'games', roomId))
    if (!snap.exists()) {
      setError('Room not found. Check the code and try again.')
      setLoading(false)
      return
    }
    // Store name so Game.jsx can use it on the join screen
    localStorage.setItem(`nim-${roomId}-pendingName`, name.trim())
    navigate(`/game/${roomId}`)
  }

  return (
    <div style={s.container}>
      <div style={s.card}>
        <div style={s.logo}>⬤</div>
        <h1 style={s.title}>Nim</h1>
        <p style={s.subtitle}>A two-player game of strategy.<br />Take the last stone to win.</p>

        {!mode && (
          <>
            <input
              style={s.input}
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && name.trim() && setMode('create')}
              autoFocus
            />
            <button
              style={s.primaryBtn}
              onClick={() => setMode('create')}
              disabled={!name.trim()}
            >
              Create Game
            </button>
            <button
              style={s.secondaryBtn}
              onClick={() => setMode('join')}
              disabled={!name.trim()}
            >
              Join with Room Code
            </button>
          </>
        )}

        {mode === 'create' && (
          <>
            <p style={s.subtitle}>
              Starting a game as <strong style={{ color: '#f1f5f9' }}>{name}</strong>
            </p>
            <button style={s.primaryBtn} onClick={createGame} disabled={loading}>
              {loading ? 'Creating...' : 'Create Room'}
            </button>
            <button style={s.ghostBtn} onClick={() => setMode(null)}>← Back</button>
          </>
        )}

        {mode === 'join' && (
          <>
            <input
              style={s.input}
              placeholder="Room code (e.g. ABC123)"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && joinGame()}
              maxLength={6}
              autoFocus
            />
            {error && <p style={s.error}>{error}</p>}
            <button
              style={s.primaryBtn}
              onClick={joinGame}
              disabled={!roomCode.trim() || loading}
            >
              {loading ? 'Joining...' : 'Join Game'}
            </button>
            <button style={s.ghostBtn} onClick={() => setMode(null)}>← Back</button>
          </>
        )}

        <p style={s.rules}>21 stones · take 1, 2, or 3 per turn · last stone wins</p>
      </div>
    </div>
  )
}

const s = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    background: '#1e293b',
    borderRadius: 20,
    padding: '48px 32px',
    maxWidth: 380,
    width: '100%',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  logo: {
    fontSize: 36,
    color: '#6366f1',
    marginBottom: -8,
  },
  title: {
    fontSize: 48,
    fontWeight: 800,
    color: '#f1f5f9',
    letterSpacing: '-2px',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 15,
    lineHeight: 1.6,
  },
  input: {
    background: '#0f172a',
    border: '1.5px solid #334155',
    borderRadius: 10,
    padding: '13px 16px',
    color: '#f1f5f9',
    fontSize: 16,
    outline: 'none',
    width: '100%',
    textAlign: 'left',
  },
  primaryBtn: {
    background: '#6366f1',
    color: 'white',
    padding: '14px 24px',
    borderRadius: 10,
    fontSize: 16,
    fontWeight: 600,
    width: '100%',
    transition: 'opacity 0.15s',
  },
  secondaryBtn: {
    background: 'transparent',
    color: '#94a3b8',
    padding: '13px 24px',
    borderRadius: 10,
    fontSize: 15,
    fontWeight: 500,
    border: '1.5px solid #334155',
    width: '100%',
  },
  ghostBtn: {
    background: 'transparent',
    color: '#64748b',
    padding: '8px',
    fontSize: 14,
    border: 'none',
  },
  error: {
    color: '#f87171',
    fontSize: 14,
  },
  rules: {
    color: '#475569',
    fontSize: 13,
    marginTop: 4,
  },
}
