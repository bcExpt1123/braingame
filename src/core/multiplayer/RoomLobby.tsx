import { useState, type ReactNode } from 'react';
import { readJSON, writeJSON } from '../storage/localStore';
import { ROOM_CODE_LENGTH } from './broker';
import { MAX_NAME_LENGTH } from './protocol';
import type { UseRoom } from './useRoom';
import { isWebRtcSupported } from './webrtc';
import './multiplayer.css';

const NAME_KEY = 'mp:name';

interface Props<C> {
  mp: UseRoom<C>;
  /** Host: starts a round. Leave out to hide the button. */
  onStart?: () => void;
  /** Shown under the start button, e.g. the board the host will deal. */
  startNote?: ReactNode;
  /** Shown in the lobby once in a room, e.g. the last round's results. */
  children?: ReactNode;
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong.';
}

/** Copies text to the clipboard, falling back to selecting it for a manual copy. */
function CopyBox({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const [ref, setRef] = useState<HTMLTextAreaElement | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      ref?.select();
    }
  };
  return (
    <div className="mp-code">
      <textarea ref={setRef} readOnly value={code} aria-label={label} rows={3} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn small primary" onClick={copy}>
        {copied ? 'Copied ✓' : 'Copy'}
      </button>
    </div>
  );
}

/** The host's 4-digit room code, big, with a copy button. */
function RoomCodeView({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* the code is short enough to read out */
    }
  };
  return (
    <div className="mp-roomcode">
      <span className="muted small">Room code</span>
      <strong className="mono" aria-label={`Room code ${code.split('').join(' ')}`}>{code}</strong>
      <button type="button" className="btn small" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>
    </div>
  );
}

/** Join with a 4-digit room code. */
function CodeJoin({ onJoin }: { onJoin: (code: string) => Promise<void> }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onJoin(code);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  return (
    <form
      className="mp-codejoin"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <input
        className="mono"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, ROOM_CODE_LENGTH))}
        inputMode="numeric"
        autoComplete="off"
        placeholder={'0'.repeat(ROOM_CODE_LENGTH)}
        aria-label="Room code"
      />
      <button className="btn primary" disabled={busy || code.length !== ROOM_CODE_LENGTH}>
        {busy ? 'Joining…' : 'Join'}
      </button>
      {error && <p className="mp-error" role="alert">{error}</p>}
    </form>
  );
}

/** A paste box with a submit button and an error line. */
function PasteBox({ label, button, onSubmit }: { label: string; button: string; onSubmit: (code: string) => Promise<void> }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(code);
      setCode('');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="mp-paste"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <textarea value={code} onChange={(e) => setCode(e.target.value)} placeholder={label} aria-label={label} rows={3} />
      <button className="btn small" disabled={busy || !code.trim()}>
        {busy ? 'Working…' : button}
      </button>
      {error && <p className="mp-error" role="alert">{error}</p>}
    </form>
  );
}

/**
 * The lobby for an online game, for any game: pick a name, host or join with copy-and-paste
 * codes, see who is in, get ready, and (host) start. Render it while there is no round.
 */
export function RoomLobby<C>({ mp, onStart, startNote, children }: Props<C>) {
  const [name, setName] = useState(() => readJSON<string>(NAME_KEY, ''));
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const saveName = (n: string) => {
    setName(n);
    writeJSON(NAME_KEY, n);
  };
  const { state } = mp;

  if (!isWebRtcSupported()) {
    return <div className="panel mp-lobby"><p>This browser doesn't support WebRTC, so online play isn't available here.</p></div>;
  }

  // ---------- not in a room ----------
  if (!state) {
    return (
      <div className="panel mp-lobby">
        <label className="field mp-name">
          <span>Your name</span>
          <input value={name} maxLength={MAX_NAME_LENGTH} placeholder="Player" onChange={(e) => saveName(e.target.value)} />
        </label>
        <div className="mp-choices">
          <section>
            <h3>Host a room</h3>
            <p className="muted small">You choose the settings and start the rounds. Invite as many players as you like.</p>
            <button className="btn primary" onClick={() => mp.host(name)}>Host</button>
          </section>
          <section>
            <h3>Join a room</h3>
            <p className="muted small">Type the {ROOM_CODE_LENGTH}-digit room code from the host.</p>
            <CodeJoin onJoin={(code) => mp.joinByCode(name, code)} />
            <details className="mp-fallback">
              <summary className="small">Got a long invite code instead?</summary>
              <PasteBox label="Invite code" button="Join" onSubmit={(code) => mp.join(name, code)} />
            </details>
          </section>
        </div>
        <p className="muted small">
          Room codes go through the free public PeerJS server, which only introduces the players. After that, the game
          runs directly between your browsers (peer to peer).
        </p>
      </div>
    );
  }

  // ---------- closed ----------
  if (state.status === 'closed') {
    return (
      <div className="panel mp-lobby">
        <p>{state.closedReason ?? 'The room is closed.'}</p>
        <button className="btn primary" onClick={mp.leave}>Back</button>
      </div>
    );
  }

  // ---------- guest waiting for the host ----------
  if (state.status === 'connecting') {
    return (
      <div className="panel mp-lobby">
        <h3>Send this reply code back to the host</h3>
        {mp.replyCode && <CopyBox code={mp.replyCode} label="Reply code" />}
        <p className="muted small mp-wait">Waiting for the host to paste it…</p>
        <button className="btn small danger" onClick={mp.leave}>Cancel</button>
      </div>
    );
  }

  // ---------- in the room ----------
  const isHost = state.role === 'host';
  const self = state.players.find((p) => p.id === state.selfId);
  const guests = state.players.filter((p) => !p.host);
  const readyCount = guests.filter((p) => p.ready).length;

  const invite = async () => {
    setInviting(true);
    setInviteError(null);
    try {
      await mp.createInvite();
    } catch (e) {
      setInviteError(errorText(e));
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="panel mp-lobby">
      <div className="mp-head">
        <h3>{isHost ? 'Your room' : 'In the room'}</h3>
        <button className="btn small danger" onClick={mp.leave}>{isHost ? 'Close room' : 'Leave'}</button>
      </div>

      <ul className="mp-players">
        {state.players.map((p) => (
          <li key={p.id} className={p.id === state.selfId ? 'self' : undefined}>
            <span className="mp-name-text">{p.name}</span>
            {p.id === state.selfId && <span className="muted small">(you)</span>}
            {p.host ? <span className="chip">host</span> : <span className={`chip${p.ready ? ' mp-ready' : ''}`}>{p.ready ? 'ready' : 'not ready'}</span>}
          </li>
        ))}
      </ul>

      {state.busy && <p className="muted small">A round is in progress. You'll play from the next one.</p>}

      {isHost ? (
        <>
          {mp.roomCode?.status === 'ready' && (
            <>
              <RoomCodeView code={mp.roomCode.code} />
              <p className="muted small">Players choose Online, type this code and press Join. Anyone can join while the room is open.</p>
            </>
          )}
          {mp.roomCode?.status === 'registering' && <p className="muted small mp-wait">Getting a room code</p>}
          {mp.roomCode?.status === 'failed' && (
            <p className="mp-error" role="alert">
              {mp.roomCode.error} {mp.roomCode.unreachable ? 'Use the invite codes below instead: they need no server.' : ''}
            </p>
          )}
          <details className="mp-fallback" open={mp.roomCode?.status === 'failed' || mp.invites.length > 0}>
            <summary className="small">Connect without the code server (long invite codes)</summary>
            <div className="mp-invites">
              <button className="btn" onClick={invite} disabled={inviting}>
                {inviting ? 'Making invite…' : '+ Invite a player'}
              </button>
              {inviteError && <p className="mp-error" role="alert">{inviteError}</p>}
              {mp.invites.map((inv) => (
                <div key={inv.id} className="mp-invite">
                  <div className="mp-invite-head">
                    <span className="small">
                      {inv.status === 'waiting' ? 'Send this invite code to one player:' : 'Reply received, connecting…'}
                    </span>
                    <button className="btn small" onClick={() => mp.cancelInvite(inv.id)}>Cancel</button>
                  </div>
                  {inv.status === 'waiting' && <CopyBox code={inv.code} label="Invite code" />}
                </div>
              ))}
              {mp.invites.some((i) => i.status === 'waiting') && (
                <PasteBox label="Paste a player's reply code here" button="Connect" onSubmit={mp.acceptReply} />
              )}
            </div>
          </details>
          {onStart && (
            <div className="mp-start">
              <button className="btn primary big" onClick={onStart} disabled={guests.length === 0}>
                Start round
              </button>
              <span className="muted small">
                {guests.length === 0 ? 'Invite at least one player.' : `${readyCount} of ${guests.length} ready`}
              </span>
              {startNote && <div className="muted small">{startNote}</div>}
            </div>
          )}
        </>
      ) : (
        <div className="mp-start">
          <button className={`btn${self?.ready ? '' : ' primary'}`} onClick={() => mp.room?.setReady(!self?.ready)}>
            {self?.ready ? 'Not ready' : "I'm ready"}
          </button>
          <span className="muted small">The host starts the round.</span>
        </div>
      )}
      {children}
    </div>
  );
}
