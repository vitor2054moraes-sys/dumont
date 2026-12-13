// Limitador de chamadas ao Claude (sample). A mesma ideia do limitador do kit-seguranca (kit_seguranca/limitador.py,
// MIT), reescrita em JS e COPIADA: o Atlas não depende do kit.
// - Conta ANTES de chamar: dois cliques seguidos não passam os dois antes de o primeiro contar.
// - Janela deslizante: no máximo `maximo` chamadas em `segundos`.
// - Progressiva: a partir de `maxFalhas` falhas SEGUIDAS (resposta fora do contrato, erro do serviço), espera `base`
//   segundos, dobrando a cada nova falha até `teto`. O acerto zera.
// - Recusada não conta: clicar durante a espera não a estica.
// - Uma chamada por vez.
// Cada chamada gasta o uso do plano de QUEM VÊ a página: o limite protege essa pessoa de um laço, de um clique
// repetido ou de uma página alterada. Guarda só horários e contagens (nada pessoal), no localStorage do navegador.
class MuitasChamadas extends Error {
  constructor(espere, regra) {
    super(`muitas chamadas; tente de novo em ${Math.max(1, Math.ceil(espere))} s`);
    this.espere = Math.max(1, Math.ceil(espere));
    this.regra = regra;
  }
}

function criarLimitador({ chave = "limite-claude", maximo = 6, segundos = 600, maxFalhas = 2, base = 30, teto = 900,
  agora = () => Date.now() / 1000, guardar = store } = {}) {
  if (!(maximo >= 1 && segundos > 0 && maxFalhas >= 1 && base > 0 && base <= teto)) throw new Error("limitador: parâmetros inválidos");
  let ocupado = false;
  const ler = () => {
    const e = guardar.get(chave, null);
    const ok = e && Array.isArray(e.t) && e.t.every(Number.isFinite) && Number.isInteger(e.falhas) && e.falhas >= 0 && Number.isFinite(e.ultima);
    return ok ? e : { t: [], falhas: 0, ultima: 0 };      // estado estranho no armazenamento: começa do zero, sem quebrar
  };
  const espera = (e, t) => {
    const janela = e.t.filter((x) => x > t - segundos && x <= t);
    if (janela.length >= maximo) return [Math.min(...janela) + segundos - t, "janela"];
    if (e.falhas >= maxFalhas) {
      const fim = e.ultima + Math.min(teto, base * 2 ** Math.min(e.falhas - maxFalhas, 30));
      if (fim > t) return [fim - t, "progressiva"];
    }
    return [0, null];
  };
  return {
    // chame ANTES de pedir ao Claude; levanta MuitasChamadas (e não conta) se for para esperar
    tentativa() {
      if (ocupado) throw new MuitasChamadas(1, "uma-por-vez");
      const t = agora(), e = ler();
      const [s, regra] = espera(e, t);
      if (s > 0) throw new MuitasChamadas(s, regra);
      e.t = e.t.filter((x) => x > t - segundos && x <= t).concat(t);
      guardar.set(chave, e);
      ocupado = true;
    },
    acertou() { ocupado = false; const e = ler(); e.falhas = 0; guardar.set(chave, e); },
    falhou() { ocupado = false; const e = ler(); e.falhas += 1; e.ultima = agora(); guardar.set(chave, e); },
    // a chamada não chegou a acontecer ou foi cancelada por quem usa: não é falha (a tentativa já contou na janela)
    soltou() { ocupado = false; },
    estado() { const t = agora(), e = ler(); const [s, regra] = espera(e, t); return { usadas: e.t.filter((x) => x > t - segundos).length, maximo, falhas: e.falhas, espere: Math.ceil(s), regra, ocupado }; },
  };
}
