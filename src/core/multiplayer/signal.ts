/**
 * Connection codes for copy-and-paste signalling.
 *
 * WebRTC peers must swap a session description (SDP) before they can connect. The site has no
 * server, so the players carry it: the host's invite code goes to a guest (chat, email, …) and
 * the guest's reply code comes back. A code is the JSON payload, deflated when the browser
 * supports it, in URL-safe base64, behind a short version prefix.
 */

export interface SignalData {
  kind: 'offer' | 'answer';
  /** Which game the code is for, so a code from another game is caught early. */
  app: string;
  /** The invite this offer / answer belongs to. */
  invite: string;
  sdp: string;
}

const PREFIX = 'bg1';

export class SignalError extends Error {
  override name = 'SignalError';
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

const canCompress = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeSignal(data: SignalData): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(data));
  if (canCompress()) return `${PREFIX}z.${toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))}`;
  return `${PREFIX}p.${toBase64Url(json)}`;
}

/** Reads a pasted code. Whitespace and line breaks added by chat apps are ignored. */
export async function decodeSignal(code: string): Promise<SignalData> {
  const clean = code.replace(/\s+/g, '');
  const m = /^bg1([zp])\.([A-Za-z0-9_-]+)$/.exec(clean);
  if (!m) throw new SignalError("That doesn't look like a connection code. Copy the whole code and try again.");
  let parsed: unknown;
  try {
    let bytes = fromBase64Url(m[2]);
    if (m[1] === 'z') {
      if (!canCompress()) throw new SignalError('This browser cannot read compressed codes. Try a newer browser.');
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    }
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) {
    if (e instanceof SignalError) throw e;
    throw new SignalError('The code is incomplete or damaged. Copy the whole code and try again.');
  }
  const d = parsed as Partial<SignalData>;
  if (
    (d.kind !== 'offer' && d.kind !== 'answer') ||
    typeof d.app !== 'string' ||
    typeof d.invite !== 'string' ||
    typeof d.sdp !== 'string'
  ) {
    throw new SignalError('The code is incomplete or damaged. Copy the whole code and try again.');
  }
  return { kind: d.kind, app: d.app, invite: d.invite, sdp: d.sdp };
}
