// Envia as notificações que estão na fila (social.avisos). Só a base de dados a chama: traz a senha de social.push_config no cabeçalho x-senha.
// Sem a senha certa, push_fila recusa e não acontece nada. Não há segredos neste ficheiro.
import { envia, novasChaves } from "./push.js";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const chaveApi = () => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); if (k.default) return { apikey: k.default }; } catch (_) { /* chave antiga */ } const s = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; return { apikey: s, Authorization: "Bearer " + s }; };
async function rpc(f: string, a: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${f}`, { method: "POST", headers: { ...chaveApi(), "Content-Type": "application/json" } as HeadersInit, body: JSON.stringify(a) });
  if (!r.ok) throw new Error(f + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.status === 204 ? null : await r.json();
}
Deno.serve(async (req) => {
  const senha = req.headers.get("x-senha") || "";
  if (req.method !== "POST" || !/^[0-9a-f]{64}$/.test(senha)) return new Response("não", { status: 403 });
  try {
    const f = await rpc("push_fila", { p_senha: senha });
    let ch = { publica: f.publica, privada: f.privada };
    if (!ch.publica) { const n = await novasChaves(); ch = await rpc("push_chaves", { p_senha: senha, p_publica: n.publica, p_privada: n.privada }); }
    const est = await Promise.all(f.itens.map(async (i: { endpoint: string }) => {
      try {
        const s = await envia(i, ch, "mailto:pkmcommunity.app@gmail.com");
        if (s === 404 || s === 410) await rpc("push_morto", { p_senha: senha, p_endpoint: i.endpoint });
        return s;
      } catch (e) { console.error("envio", String(e)); return 0; }
    }));
    if (est.length) console.log("enviados", est.join(","));
    return Response.json({ n: est.length, est });
  } catch (e) {
    console.error(String(e));
    return new Response("erro", { status: String(e).includes("403") || String(e).includes("401") ? 403 : 500 });
  }
});
