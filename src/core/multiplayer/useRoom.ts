import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BrokerError, hostWithCode, joinWithCode, parseRoomCode, ROOM_CODE_LENGTH } from './broker';
import { Room, type RoomMessage, type RoomState } from './room';
import { answerInvite, HostInvites, type Invite, type RtcOptions } from './webrtc';

const noopSubscribe = () => () => {};
const NO_INVITES: Invite[] = [];

/** The host's 4-digit room code (see broker.ts). */
export type RoomCode =
  | { status: 'registering' }
  | { status: 'ready'; code: string }
  | { status: 'failed'; error: string; unreachable: boolean };

interface Session<C> {
  room: Room<C>;
  invites?: HostInvites;
  /** Host only. */
  roomCode?: RoomCode;
  /** Guest only: the code to send back to the host (copy-and-paste joining). */
  replyCode?: string;
  /** Shared by every copy of the session object; closes links and the code registration. */
  closers: (() => void)[];
}

export interface UseRoom<C> {
  /** The room, or null before hosting / joining. */
  room: Room<C> | null;
  state: RoomState<C> | null;
  /** Host: open invites. */
  invites: Invite[];
  /** Host: the 4-digit code guests type to join. Null for guests and before hosting. */
  roomCode: RoomCode | null;
  /** Guest: the reply code for the host (copy-and-paste joining). */
  replyCode: string | null;
  /** Opens a room and registers a 4-digit code for it. The copy-and-paste invites also work. */
  host(name: string): void;
  /** Joins with a 4-digit room code. Resolves once in the room; rejects with a readable message. */
  joinByCode(name: string, code: string): Promise<void>;
  /** Copy-and-paste joining: reads the host's invite code and resolves once the reply code is ready. */
  join(name: string, inviteCode: string): Promise<void>;
  createInvite(): Promise<Invite>;
  acceptReply(code: string): Promise<void>;
  cancelInvite(id: string): void;
  /** Leaves the room and goes back to the start. */
  leave(): void;
}

/**
 * Hosting or joining a room over WebRTC, for any game. `app` (usually the game id) is written
 * into the codes, so a code from another game is refused. The room is left on unmount.
 */
export function useRoom<C>(app: string, options?: RtcOptions): UseRoom<C> {
  const [session, setSession] = useState<Session<C> | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const room = session?.room ?? null;
  const state = useSyncExternalStore(room?.subscribe ?? noopSubscribe, () => room?.state ?? null);
  const invitesSource = session?.invites;
  const invites = useSyncExternalStore(invitesSource?.subscribe ?? noopSubscribe, () => invitesSource?.list ?? NO_INVITES);

  const end = useCallback((s: Session<C> | null) => {
    if (!s) return;
    s.room.leave();
    s.invites?.closeAll();
    for (const close of s.closers.splice(0)) close();
  }, []);

  // Leave when the component goes away, and tell the others when the tab closes.
  useEffect(() => {
    const onUnload = () => end(sessionRef.current);
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.removeEventListener('pagehide', onUnload);
      end(sessionRef.current);
    };
  }, [end]);

  const host = useCallback(
    (name: string) => {
      end(sessionRef.current);
      const r = Room.host<C>(name);
      const invites = new HostInvites(app, (ch) => r.addPeer(ch), optionsRef.current);
      const closers: (() => void)[] = [];
      setSession({ room: r, invites, roomCode: { status: 'registering' }, closers });
      const current = () => sessionRef.current?.room === r && r.state.status !== 'closed';
      const setCode = (roomCode: RoomCode) => setSession((s) => (s?.room === r ? { ...s, roomCode } : s));
      hostWithCode(app, (ch) => r.addPeer(ch), optionsRef.current).then(
        (hosted) => {
          if (!current()) return hosted.close();
          closers.push(hosted.close);
          setCode({ status: 'ready', code: hosted.code });
        },
        (e: unknown) => {
          if (!current()) return;
          setCode({
            status: 'failed',
            error: e instanceof Error ? e.message : 'Could not get a room code.',
            unreachable: e instanceof BrokerError && e.unreachable,
          });
        },
      );
    },
    [app, end],
  );

  const joinByCode = useCallback(
    async (name: string, raw: string) => {
      const code = parseRoomCode(raw);
      if (!code) throw new BrokerError(`Enter the ${ROOM_CODE_LENGTH}-digit room code from the host.`);
      end(sessionRef.current);
      setSession(null);
      const joined = await joinWithCode(app, code, optionsRef.current);
      const r = Room.guest<C>(name);
      r.attachHost(joined.channel);
      setSession({ room: r, closers: [joined.close] });
    },
    [app, end],
  );

  const join = useCallback(
    async (name: string, inviteCode: string) => {
      end(sessionRef.current);
      const link = await answerInvite(app, inviteCode, optionsRef.current);
      const r = Room.guest<C>(name);
      link.channel.then(
        (ch) => r.attachHost(ch),
        (e: unknown) => r.fail(e instanceof Error ? e.message : 'Could not connect.'),
      );
      setSession({ room: r, replyCode: link.code, closers: [link.close] });
    },
    [app, end],
  );

  const createInvite = useCallback(async () => {
    const inv = sessionRef.current?.invites;
    if (!inv) throw new Error('Only the host can invite.');
    return inv.create();
  }, []);

  const acceptReply = useCallback(async (code: string) => {
    const inv = sessionRef.current?.invites;
    if (!inv) throw new Error('Only the host can accept replies.');
    await inv.accept(code);
  }, []);

  const cancelInvite = useCallback((id: string) => sessionRef.current?.invites?.cancel(id), []);

  const leave = useCallback(() => {
    end(sessionRef.current);
    setSession(null);
  }, [end]);

  return {
    room,
    state,
    invites,
    roomCode: session?.roomCode ?? null,
    replyCode: session?.replyCode ?? null,
    host,
    joinByCode,
    join,
    createInvite,
    acceptReply,
    cancelInvite,
    leave,
  };
}

/** Subscribes to game messages from the other players. The handler may change between renders. */
export function useRoomMessages<T = unknown>(room: Pick<Room, 'onMessage'> | null, handler: (m: RoomMessage<T>) => void): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => room?.onMessage<T>((m) => ref.current(m)), [room]);
}
