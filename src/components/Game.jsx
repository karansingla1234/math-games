import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'

export default function Game() {
  const { roomId } = useParams()
  const navigate = useNavigate()

  const [game, setGame] = useState(null)
  const [myPlayer, setMyPlayer] = useState(null) // 1 or 2
  const [joinName, setJoinName] = useState('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  // Determine which player I am from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`nim-${roomId}`)
    if (stored) setMyPlayer(Number(stored))

    // Pre-fill name if they came from the join flow on Home
    const pendingName = localStorage.getItem(`nim-${roomId}-pendingName`)
    if (pendingName) setJoinName(pendingName)
  }, [roomId])

  // Live listener on game document
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'games', roomId), (snap) => {
      if (!snap.exists()) {
        navigate('/')
        return
      }
      setGame(snap.data())
      setLoading(false)
    })
    return unsub
  }, [roomId, navigate])

  const joinGame = async () => {
    if (!joinName.trim()) return
    await updateDoc(doc(db, 'games', roomId), {
      player2: joinName.trim(),
      status: 'playing',
    })
    localStorage.setItem(`nim-${roomId}`, '2')
    localStorage.removeItem(`nim-${roomId}-pendingName`)
    setMyPlayer(2)
  }

  const takeStones = async (count) => {
    if (!game || game.status !== 'playing') return
    if (game.currentPlayer !== myPlayer) return
    if (count > game.pile) return

    const newPile = game.pile - count
    if (newPile === 0) {
      await updateDoc(doc(db, 'games', roomId), {
        pile: 0,
        status: 'finished',
        winner: myPlayer,
      })
    } else {
      await updateDoc(doc(db, 'games', roomId), {
        pile: newPile,
        currentPlayer: myPlayer === 1 ? 2 : 1,
      })
    }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return <div style={s.center}><div style={s.spinner} /></div>
  }
  if (!game) return null

  const isMyTurn = game.currentPlayer === myPlayer && game.status === 'playing'
  const myName = myPlayer === 1 ? game.player1 : game.player2
  const opponentName = myPlayer === 1 ? game.player2 : game.player1

  // ── Join screen (player 2 arriving for the first time) ──
  if (!myPlayer || (myPlayer !== 1 && !game.player2)) {
    return (
      <div style={s.center}>
        <div style={s.card}>
          <div style={s.logo}>⬤</div>
          <h2 style={s.title}>Join Game</h2>
          <p style={s.subtitle}>
            <strong style={{ color: '#f1f5f9' }}>{game.player1}</strong> is waiting for you
          </p>
          <p style={{ ...s.subtitle, fontSize: 13 }}>Room: <strong style={{ color: '#6366f1' }}>{roomId}</strong></p>
          <input
            style={s.input}
            placeholder="Your name"
            value={joinName}
            onChange={e => setJoinName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && joinGame()}
            autoFocus
          />
          <button style={s.primaryBtn} onClick={joinGame} disabled={!joinName.trim()}>
            Join Game
          </button>
        </div>
      </div>
    )
  }

  // ── Waiting for player 2 ──
  if (game.status === 'waiting') {
    return (
      <div style={s.center}>
        <div style={s.card}>
          <div style={s.logo}>⬤</div>
          <h2 style={s.title}>Waiting...</h2>
          <p style={s.subtitle}>Share this link with your opponent</p>
          <div style={s.linkBox}>
            <span style={s.linkText}>{window.location.href}</span>
          </div>
          <button style={s.primaryBtn} onClick={copyLink}>
            {copied ? '✓ Copied!' : 'Copy Link'}
          </button>
          <p style={{ ...s.subtitle, fontSize: 13 }}>
            Or share the room code: <strong style={{ color: '#6366f1', letterSpacing: 2 }}>{roomId}</strong>
          </p>
        </div>
      </div>
    )
  }

  // ── Game finished ──
  if (game.status === 'finished') {
    const won = game.winner === myPlayer
    const winnerName = game.winner === 1 ? game.player1 : game.player2
    return (
      <div style={s.center}>
        <div style={s.card}>
          <div style={{ fontSize: 56, marginBottom: 4 }}>{won ? '🎉' : '😔'}</div>
          <h2 style={s.title}>{won ? 'You win!' : 'You lose!'}</h2>
          <p style={s.subtitle}>
            <strong style={{ color: '#f1f5f9' }}>{winnerName}</strong> took the last stone
          </p>
          <button style={s.primaryBtn} onClick={() => navigate('/')}>
            Play Again
          </button>
        </div>
      </div>
    )
  }

  // ── Active game ──
  const p1Active = game.currentPlayer === 1
  const p2Active = game.currentPlayer === 2

  return (
    <div style={s.page}>
      {/* Players bar */}
      <div style={s.playersBar}>
        <div style={{
          ...s.playerChip,
          background: p1Active ? '#6366f1' : '#1e293b',
          border: '2px solid #6366f1',
          color: p1Active ? 'white' : '#94a3b8',
        }}>
          {game.player1}{myPlayer === 1 ? ' (you)' : ''}
          {p1Active && <span style={s.dot} />}
        </div>
        <span style={{ color: '#334155', fontSize: 13 }}>vs</span>
        <div style={{
          ...s.playerChip,
          background: p2Active ? '#f59e0b' : '#1e293b',
          border: '2px solid #f59e0b',
          color: p2Active ? '#0f172a' : '#94a3b8',
        }}>
          {p2Active && <span style={{ ...s.dot, background: '#0f172a' }} />}
          {game.player2}{myPlayer === 2 ? ' (you)' : ''}
        </div>
      </div>

      {/* Turn message */}
      <p style={s.turnMsg}>
        {isMyTurn
          ? '⬤ Your turn — pick a number'
          : `Waiting for ${opponentName}...`}
      </p>

      {/* Stone count */}
      <div style={s.pileCount}>{game.pile}</div>
      <p style={s.pileLabel}>stones remaining</p>

      {/* Stone grid */}
      <div style={s.stonesGrid}>
        {Array.from({ length: game.pile }).map((_, i) => (
          <div
            key={i}
            style={{
              ...s.stone,
              background: myPlayer === 1 ? '#6366f1' : '#f59e0b',
            }}
          />
        ))}
      </div>

      {/* Take buttons */}
      {isMyTurn && (
        <div style={s.actions}>
          {[1, 2, 3].map(n => (
            <button
              key={n}
              style={{
                ...s.takeBtn,
                opacity: n > game.pile ? 0.25 : 1,
                cursor: n > game.pile ? 'not-allowed' : 'pointer',
              }}
              onClick={() => takeStones(n)}
              disabled={n > game.pile}
            >
              Take {n}
            </button>
          ))}
        </div>
      )}

      {!isMyTurn && (
        <p style={s.waitMsg}>Waiting for {opponentName} to move...</p>
      )}

      <p style={s.rulesHint}>Take 1, 2, or 3 stones per turn · last stone wins</p>
    </div>
  )
}

const s = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 20px',
    gap: 20,
  },
  center: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  spinner: {
    width: 32,
    height: 32,
    border: '3px solid #334155',
    borderTopColor: '#6366f1',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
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
    fontSize: 28,
    color: '#6366f1',
    marginBottom: -4,
  },
  title: {
    fontSize: 32,
    fontWeight: 800,
    color: '#f1f5f9',
    letterSpacing: '-1px',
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
  },
  linkBox: {
    background: '#0f172a',
    borderRadius: 10,
    padding: '12px 14px',
    wordBreak: 'break-all',
  },
  linkText: {
    color: '#64748b',
    fontSize: 13,
  },
  playersBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  playerChip: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 16px',
    borderRadius: 20,
    fontWeight: 600,
    fontSize: 14,
    transition: 'all 0.2s',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: 'rgba(255,255,255,0.7)',
    display: 'inline-block',
  },
  turnMsg: {
    fontSize: 16,
    fontWeight: 500,
    color: '#94a3b8',
  },
  pileCount: {
    fontSize: 88,
    fontWeight: 800,
    color: '#f1f5f9',
    lineHeight: 1,
    letterSpacing: '-4px',
  },
  pileLabel: {
    fontSize: 14,
    color: '#475569',
    marginTop: -8,
  },
  stonesGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    maxWidth: 400,
    padding: '8px 0',
  },
  stone: {
    width: 26,
    height: 26,
    borderRadius: '50%',
    opacity: 0.8,
  },
  actions: {
    display: 'flex',
    gap: 12,
    marginTop: 8,
  },
  takeBtn: {
    background: '#1e293b',
    color: '#f1f5f9',
    border: '2px solid #334155',
    borderRadius: 12,
    padding: '16px 28px',
    fontSize: 16,
    fontWeight: 600,
    transition: 'border-color 0.15s, background 0.15s',
  },
  waitMsg: {
    color: '#475569',
    fontSize: 15,
    fontStyle: 'italic',
  },
  rulesHint: {
    color: '#334155',
    fontSize: 13,
    marginTop: 8,
  },
}
