// Atlas de Engenharia: interface.
const CAMADAS = {
  mec: { nome: "Mecânica", desc: "estrutura, movimento e transmissão" },
  ele: { nome: "Elétrica de potência", desc: "baterias, motores, cabos e chaves que levam a energia" },
  eln: { nome: "Eletrônica e controle", desc: "processadores, sensores, rádio e software" },
  est: { nome: "Estética e acessórios", desc: "aparência, luzes e proteção; não mudam o funcionamento" },
};
const NIVEIS = ["Visão geral", "Sistemas", "Peças", "Engenharia", "Especialista"];
const SECOES = [
  ["projetos", "Projetos"], ["desenho", "Desenho 3D"], ["ligacoes", "Ligações"], ["pecas", "Peças"],
  ["dinamica", "Dinâmica"], ["pcb", "Placa PCB"], ["codigo", "Código"], ["consertar", "Consertar"], ["treino", "Treino"],
];
const VISTAS = [["montado", "Montado"], ["explodido", "Explodido"], ["desmontar", "Desmontar"], ["corte", "Corte"], ["camadas", "Camadas"]];
const FIG_SECS = ["desenho"];

const store = {
  get(k, d) { try { const v = localStorage.getItem("atlas:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("atlas:" + k, JSON.stringify(v)); } catch {} },
};

const REDUZ = matchMedia("(prefers-reduced-motion: reduce)");
const S = {
  m: store.get("m", "motor"),
  choice: store.get("choice", {}),
  sec: "projetos",
  view: "montado",
  depth: store.get("depth", 1),
  planta: !!store.get("planta", 0), // o desenho em azul de projeto (interface/planta.js)
  sel: null,
  off: new Set(),
  spin: !REDUZ.matches,
  turn: false,
  cam: {},
  soltas: {}, // peças soltas da vista Explodido, por máquina (só na memória)
  dyn: {},
  q: "",
  grp: "",
  pcb: { F: true, B: true, Z: true, S: true, modo: "2d", baixo: false, net: null, part: null, cam: null },
  file: {},
};
if (!MACHINES.find((m) => m.id === S.m)) S.m = "motor";

const $ = (q, el = document) => el.querySelector(q);
const machine = () => MACHINES.find((m) => m.id === S.m);
const choiceOf = (id) => (S.choice[id] = S.choice[id] || {});
const num = (v, d) => fmt(v, d);
let MODEL = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const camOf = (id) => {
  const g = GEO[id];
  return (S.cam[id] = S.cam[id] || { az: g.az, el: g.el });
};

