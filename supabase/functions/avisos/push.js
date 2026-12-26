// Notificações Web Push só com WebCrypto: cifra RFC 8291 (aes128gcm) e assinatura VAPID RFC 8292.
const te = new TextEncoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const de64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const junta = (...l) => { const o = new Uint8Array(l.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length } return o };
async function hkdf(salt, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
export async function novasChaves() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publica: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), privada: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
export async function cifra(texto, p256dh, auth) {
  const ua = de64u(p256dh), eu = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', eu.publicKey)), uaK = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const seg = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaK }, eu.privateKey, 256));
  const ikm = await hkdf(de64u(auth), seg, junta(te.encode('WebPush: info\0'), ua, pub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cek, junta(te.encode(texto), new Uint8Array([2]))));
  return junta(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, c);
}
export async function vapid(endpoint, chaves, contacto) {
  const p = b64u(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: contacto })));
  const k = await crypto.subtle.importKey('jwk', { ...chaves.privada, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${p}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(p)))}, k=${chaves.publica}`;
}
// o que cada aviso diz. Nunca leva o texto da mensagem: aparece no ecrã bloqueado
const T = {
  pt: { pedido: ['Pedido de amizade', '{n} pediu-te amizade.'], aceite: ['Já são amigos', '{n} aceitou o teu pedido.'], mensagem: ['{n}', 'Enviou-te uma mensagem.'], denuncia: ['Nova denúncia', 'Há uma denúncia por ver.'], ligado: ['Notificações ligadas', 'Avisamos-te de pedidos de amizade e mensagens.'] },
  en: { pedido: ['Friend request', '{n} sent you a friend request.'], aceite: ["You're now friends", '{n} accepted your request.'], mensagem: ['{n}', 'Sent you a message.'], denuncia: ['New report', 'There is a report to review.'], ligado: ['Notifications on', "We'll let you know about friend requests and messages."] },
  es: { pedido: ['Solicitud de amistad', '{n} te ha pedido amistad.'], aceite: ['Ya sois amigos', '{n} ha aceptado tu solicitud.'], mensagem: ['{n}', 'Te ha enviado un mensaje.'], denuncia: ['Nueva denuncia', 'Hay una denuncia por revisar.'], ligado: ['Notificaciones activadas', 'Te avisaremos de solicitudes de amistad y mensajes.'] },
  fr: { pedido: ["Demande d'ami", "{n} t'a demandé en ami."], aceite: ['Vous êtes maintenant amis', '{n} a accepté ta demande.'], mensagem: ['{n}', "T'a envoyé un message."], denuncia: ['Nouveau signalement', 'Il y a un signalement à voir.'], ligado: ['Notifications activées', "On te prévient des demandes d'ami et des messages."] },
};
export function texto(i) {
  const f = s => s.replace('{n}', () => i.nome || ''), [t, b] = (T[i.idioma] || T.pt)[i.tipo];
  return { t: f(t), b: f(b), g: i.tipo + (i.codigo ? '-' + i.codigo : ''), u: i.tipo === 'mensagem' || i.tipo === 'aceite' ? '/#ir=dm-' + i.codigo : i.tipo === 'denuncia' ? '/#ir=denuncias' : '/#ir=amigos', l: i.idioma };
}
export async function envia(i, chaves, contacto, f = fetch) {
  const corpo = await cifra(JSON.stringify(texto(i)), i.p256dh, i.auth);
  const r = await f(i.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { Authorization: await vapid(i.endpoint, chaves, contacto), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' }, body: corpo });
  await r.body?.cancel?.(); return r.status;
}
