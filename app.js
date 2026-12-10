/* Se der qualquer erro, aparece uma faixa vermelha no topo com o motivo
   (e o site volta a mostrar o conteúdo, sem efeitos) */
window.addEventListener("error", function (e) {
  document.documentElement.classList.remove("js");
  var d = document.getElementById("erroJs");
  if (!d) { d = document.createElement("div"); d.id = "erroJs"; document.body.appendChild(d); }
  d.textContent = "Erro no site: " + e.message + " (linha " + e.lineno + ")";
});

/* ===== Firebase ===== */
const firebaseConfig = {
  apiKey: "AIzaSyBxt0S_NGB4fatTd6x0CP2BPhqVxvPJcKs",
  authDomain: "claudia-fitness-d5d8e.firebaseapp.com",
  projectId: "claudia-fitness-d5d8e",
  storageBucket: "claudia-fitness-d5d8e.firebasestorage.app",
  messagingSenderId: "613004915926",
  appId: "1:613004915926:web:e4636bcc3941b86e660577"
};

const WHATSAPP = "558494293320";
const TAM = ["PP", "P", "M", "G", "GG"];

/* ===== As peças da loja =====
   Para colocar fotos reais, adicione "fotos" na peça, na ordem dos ângulos:
   fotos: ["img/regata-frente.jpg", "img/regata-costas.jpg", "img/regata-lado.jpg"]
   Para dar nome a cada foto, use "angulos": ["Frente", "Costas", "Lateral"]
   Sem fotos, aparece o desenho "CF" com o nome do ângulo. */
const PADRAO = [
  { id: "c1", nome: "Conjunto Top e Short Laranja", cat: "Conjuntos", preco: 139.9, cor: "rosa", t: TAM,
    fotos: ["img/conjunto-laranja-frente.jpg", "img/conjunto-laranja-top.jpg", "img/conjunto-laranja-short.jpg", "img/conjunto-laranja-detalhe.jpg"],
    angulos: ["Conjunto", "Top", "Short", "Detalhe"] },
  { id: "p1", nome: "Blusa Regata Rosa",        cat: "Blusas", preco: 69.9,  cor: "rosa",   t: TAM },
  { id: "p2", nome: "Blusa Cropped Preta",      cat: "Blusas", preco: 74.9,  cor: "preto",  t: TAM },
  { id: "p3", nome: "Blusa Manga Longa Branca", cat: "Blusas", preco: 89.9,  cor: "branco", t: TAM },
  { id: "p6", nome: "Short Cintura Alta Rosa",  cat: "Shorts", preco: 79.9,  cor: "rosa",   t: TAM },
  { id: "p7", nome: "Short Bike Preto",         cat: "Shorts", preco: 69.9,  cor: "preto",  t: TAM },
  { id: "p8", nome: "Short Esportivo Branco",   cat: "Shorts", preco: 64.9,  cor: "branco", t: TAM },
  /* moda infantil (linha: "infantil" aparece na seção "Moda infantil") */
  { id: "k1", nome: "Vestido Infantil Floral",  cat: "Vestidos",  linha: "infantil", preco: 79.9, cor: "rosa",   t: ["2", "4", "6", "8", "10"] },
  { id: "k2", nome: "Conjunto Infantil Blusa e Short", cat: "Conjuntos", linha: "infantil", preco: 89.9, cor: "branco", t: ["2", "4", "6", "8", "10"] },
  { id: "k3", nome: "Macacão Infantil Rosa",    cat: "Macacões", linha: "infantil", preco: 99.9, cor: "rosa", t: ["2", "4", "6", "8", "10"] }
];
const ehKids = (p) => p.linha === "infantil";
/* PRODUTOS = o que aparece na loja (vem do banco de dados; PADRAO só aparece se o banco ainda estiver vazio ou fora do ar) */
let PRODUTOS = [], TODOS = [], doBanco = false, bancoOk = false, souAdmin = false, lojaPronta = false;
const CORES = ["rosa", "preto", "branco"];
const ANGULOS = ["Frente", "Costas", "Lateral", "Detalhe", "Look completo"];

/* As fileiras de carrossel: Destaques (todas as peças), uma por categoria e os favoritos */
const slug = (s) => semAcento(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/* CATS = lista de categorias escolhida pela dona no painel (null = ainda não escolheu: usa as categorias das peças) */
let CATS = null, CATFOTOS = {};
const mesmaCat = (a, b) => semAcento(a).trim() === semAcento(b).trim();
function catsLoja() {
  const base = Array.isArray(CATS) ? CATS : PRODUTOS.filter((p) => !ehKids(p)).map((p) => p.cat);
  const r = [];
  base.forEach((c) => { if (!r.some((x) => mesmaCat(x, c))) r.push(c); });
  return r;
}
/* só aparecem as categorias que têm ao menos uma peça */
const catsComPeca = () => catsLoja().filter((c) => PRODUTOS.some((p) => !ehKids(p) && mesmaCat(p.cat, c)));
function linhasLoja() {
  const ad = PRODUTOS.filter((p) => !ehKids(p));
  return [{ id: "linha-destaques", titulo: "Destaques", itens: ad }]
    .concat(catsComPeca().map((c) => ({ id: "linha-" + slug(c), titulo: c, itens: ad.filter((p) => mesmaCat(p.cat, c)) })))
    .concat([{ id: "linha-favoritos", titulo: "Seus favoritos", itens: PRODUTOS.filter((p) => favs.includes(p.id)) }]);
}
/* seção "Moda infantil": uma fileira por categoria das peças infantis */
function linhasKids() {
  const ks = PRODUTOS.filter(ehKids), cats = [];
  ks.forEach((p) => { if (!cats.some((c) => mesmaCat(c, p.cat))) cats.push(p.cat); });
  const porCat = cats.map((c) => ({ id: "kids-" + slug(c), titulo: c, itens: ks.filter((p) => mesmaCat(p.cat, c)) }));
  return cats.length > 1 ? [{ id: "kids-todas", titulo: "Todas as peças", itens: ks }].concat(porCat) : porCat;
}
const hexOk = (h) => /^#[0-9a-fA-F]{6}$/.test(h);
/* garante que toda peça vinda do banco tem os campos que a loja usa */
const norm = (p) => ({ ...p, linha: p.linha === "infantil" ? "infantil" : "fitness", preco: Number(p.preco) || 0, cat: String(p.cat || "Peças"),
  t: Array.isArray(p.t) && p.t.length ? p.t.map(String) : TAM,
  cores: Array.isArray(p.cores) ? p.cores : [], fotos: Array.isArray(p.fotos) ? p.fotos : [] });

/* se algum elemento não existir na página, usa um elemento vazio para o resto do código não parar */
const $ = (id) => document.getElementById(id) || document.createElement("div");
const brl = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const corDe = (p) => (CORES.includes(p.cor) ? p.cor : "rosa");
const nomeAngulo = (p, i) => (Array.isArray(p.angulos) && p.angulos[i]) || ANGULOS[i] || "Foto " + (i + 1);
const semAcento = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CORACAO = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.6 0 5.8 3.5 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
const qtdAngulos = (p) => (Array.isArray(p.fotos) && p.fotos.length ? p.fotos.length : 3);

/* ---------- Efeito de entrada ao rolar a página ---------- */
document.documentElement.classList.add("js");
let revAgendado = false;

function revisar() {
  revAgendado = false;
  const pend = document.querySelectorAll(".rev:not(.visivel)");
  if (!pend.length) return;
  const h = window.innerHeight;
  pend.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < h * 0.9) el.classList.add("visivel");
  });
}

function agendarRev() {
  if (revAgendado) return;
  revAgendado = true;
  requestAnimationFrame(revisar);
}
window.addEventListener("scroll", agendarRev, { passive: true });
window.addEventListener("resize", agendarRev);
window.addEventListener("load", agendarRev);

/* ---------- Toast ---------- */
let tt;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => { t.hidden = true; }, 3200);
}

/* ---------- Foto (ou desenho) de cada ângulo ---------- */
function fotoHTML(p, i, comRotulo) {
  const ang = nomeAngulo(p, i);
  const url = Array.isArray(p.fotos) ? p.fotos[i] : "";
  const rot = comRotulo ? `<small class="angulo">${esc(ang)}</small>` : "";
  if (url) return `<img src="${esc(url)}" alt="${esc(p.nome)} - ${esc(ang)}" loading="lazy" draggable="false">${rot}`;
  return `CF${rot}`;
}

/* ---------- Favoritos (cada conta tem os seus; sem login não há favoritos) ---------- */
let favs = [];
const chaveFavs = () => (user ? "cf_fav_" + user.uid : null);

function carregarFavs() {
  const chave = chaveFavs();
  if (!chave) { favs = []; return; }
  try {
    const bruto = JSON.parse(localStorage.getItem(chave) || "[]");
    favs = Array.isArray(bruto) ? bruto.filter((id) => PRODUTOS.some((p) => p.id === id)) : [];
  } catch (e) { favs = []; }
}

function favBotao(id) {
  const on = favs.includes(id);
  return `<button type="button" class="fav" data-fav="${esc(id)}" aria-pressed="${on}" aria-label="${on ? "Remover dos favoritos" : "Favoritar"}">${CORACAO}</button>`;
}

function alternarFav(id) {
  if (!user) {
    if (dlgFav.open) dlgFav.close();
    return abrirConta("entrar", "Entre na sua conta para salvar seus favoritos.");
  }
  const on = !favs.includes(id);
  favs = on ? favs.concat(id) : favs.filter((x) => x !== id);
  try { localStorage.setItem(chaveFavs(), JSON.stringify(favs)); } catch (e) {}
  renderLinhas(true);
  renderFavs();
  const z = $("zFav");
  if (zId === id) {
    z.setAttribute("aria-pressed", String(on));
    z.setAttribute("aria-label", on ? "Remover dos favoritos" : "Favoritar");
  }
  toast(on ? "Adicionado aos favoritos" : "Removido dos favoritos");
}

/* ---------- Catálogo em carrossel ---------- */
function cardHTML(p) {
  return `
    <article class="card" data-id="${esc(p.id)}" tabindex="0" aria-label="${esc(p.nome)}, ${brl(p.preco)}">
      <div class="foto c-${corDe(p)}" aria-hidden="true">${fotoHTML(p, 0, false)}</div>
      ${favBotao(p.id)}
      <div class="info">
        <h3>${esc(p.nome)}</h3>
        <span class="preco">${brl(p.preco)}</span>
      </div>
    </article>`;
}

/* semEfeito = redesenha sem a animação de entrada e sem perder a posição dos carrosséis */
function desenharLinhas(el, defs, semEfeito) {
  const pos = {};
  el.querySelectorAll(".linha").forEach((l) => { pos[l.id] = l.querySelector(".carrossel").scrollLeft; });
  el.innerHTML = defs.map((l) => {
    const itens = l.itens;
    if (!itens.length) return "";
    return `
    <div class="linha" id="${esc(l.id)}">
      <div class="linha-topo rev${semEfeito ? " visivel" : ""}"><h2>${esc(l.titulo)}</h2><small>${itens.length} ${itens.length === 1 ? "peça" : "peças"}</small></div>
      <div class="carrossel">${itens.map(cardHTML).join("")}</div>
    </div>`;
  }).join("");
  el.querySelectorAll(".linha").forEach((l) => {
    const c = l.querySelector(".carrossel");
    ativarCarrossel(c);
    if (pos[l.id]) c.scrollLeft = pos[l.id];
  });
}

function renderLinhas(semEfeito) {
  if (!PRODUTOS.length) {
    $("linhas").innerHTML = '<p class="vazio">' + (lojaPronta ? "Novidades chegando em breve." : "Carregando as peças…") + "</p>";
    $("infantil").hidden = $("linkInfantil").hidden = false;
    $("linhasKids").innerHTML = '<p class="vazio">' + (lojaPronta ? "Novidades para as pequenas chegando em breve." : "Carregando as peças…") + "</p>";
    return;
  }
  desenharLinhas($("linhas"), linhasLoja(), semEfeito);
  const k = linhasKids();
  $("infantil").hidden = $("linkInfantil").hidden = false;
  desenharLinhas($("linhasKids"), k, semEfeito);
  if (!k.length) $("linhasKids").innerHTML = '<p class="vazio">Novidades para as pequenas chegando em breve.</p>';
}

/* arrastar com o mouse no PC (no celular o dedo já arrasta sozinho) */
function ativarCarrossel(c) {
  let ponteiro = null, x0 = 0, s0 = 0, moveu = false;
  c.addEventListener("dragstart", (e) => e.preventDefault());
  c.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    ponteiro = e.pointerId; x0 = e.clientX; s0 = c.scrollLeft; moveu = false;
  });
  c.addEventListener("pointermove", (e) => {
    if (ponteiro !== e.pointerId) return;
    const dx = e.clientX - x0;
    if (!moveu && Math.abs(dx) > 6) {
      moveu = true;
      c.classList.add("arrastando");
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
    }
    if (moveu) c.scrollLeft = s0 - dx;
  });
  const soltar = (e) => {
    if (ponteiro !== e.pointerId) return;
    ponteiro = null;
    c.classList.remove("arrastando");
    if (moveu) {
      c.dataset.arrastou = "1"; /* impede que soltar o mouse abra a peça */
      setTimeout(() => { delete c.dataset.arrastou; }, 0);
    }
  };
  c.addEventListener("pointerup", soltar);
  c.addEventListener("pointercancel", soltar);
}

const cliqueLinhas = (e) => {
  const car = e.target.closest(".carrossel");
  if (car && car.dataset.arrastou) return;

  const f = e.target.closest(".fav");
  if (f) return alternarFav(f.dataset.fav);

  const card = e.target.closest(".card");
  if (card) abrirProduto(card.dataset.id, null);
};
const teclaLinhas = (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("card")) {
    e.preventDefault();
    abrirProduto(e.target.dataset.id, null);
  }
};
["linhas", "linhasKids"].forEach((id) => {
  $(id).addEventListener("click", cliqueLinhas);
  $(id).addEventListener("keydown", teclaLinhas);
});

/* ---------- Zoom da peça com setas de ângulos ---------- */
const dlgProduto = $("dlgProduto");
let zId = null, zIdx = 0, zTotal = 1;

function irPara(i) {
  zIdx = (i + zTotal) % zTotal;
  $("zTrilho").style.transform = "translateX(" + (-zIdx * 100) + "%)";
  $("zPontos").querySelectorAll("button").forEach((b, n) => b.setAttribute("aria-current", String(n === zIdx)));
}

function abrirProduto(id, tamanho) {
  const p = PRODUTOS.find((x) => x.id === id);
  if (!p) return;
  zId = p.id;
  zTotal = qtdAngulos(p);
  const cor = corDe(p);
  let slides = "", pontos = "";
  for (let i = 0; i < zTotal; i++) {
    slides += `<div class="foto c-${cor}" aria-hidden="true">${fotoHTML(p, i, true)}</div>`;
    pontos += `<button type="button" data-ir="${i}" aria-label="Ver ${esc(nomeAngulo(p, i))}"></button>`;
  }
  $("zTrilho").innerHTML = slides;
  $("zPontos").innerHTML = pontos;
  $("zAnt").hidden = $("zProx").hidden = $("zPontos").hidden = zTotal < 2;
  irPara(0);
  $("zCat").textContent = (ehKids(p) ? "Infantil · " : "") + p.cat;
  $("zNome").textContent = p.nome;
  const fav = favs.includes(p.id);
  $("zFav").setAttribute("aria-pressed", String(fav));
  $("zFav").setAttribute("aria-label", fav ? "Remover dos favoritos" : "Favoritar");
  $("zPreco").textContent = brl(p.preco);
  $("zTam").innerHTML = p.t.map((t) =>
    `<label><input type="radio" name="z-tam" value="${esc(t)}" ${t === (tamanho || p.t[0]) ? "checked" : ""}><span>${esc(t)}</span></label>`
  ).join("");
  const cores = (p.cores || []).filter((c) => c && c.nome && hexOk(c.hex));
  $("zCorBox").hidden = !cores.length;
  $("zCor").innerHTML = cores.map((c, i) =>
    `<label class="cor-op"><input type="radio" name="z-cor" value="${esc(c.nome)}" ${i === 0 ? "checked" : ""}><span style="background:${c.hex}" title="${esc(c.nome)}"></span></label>`
  ).join("");
  $("zCorNome").textContent = cores.length ? cores[0].nome : "";
  if (!dlgProduto.open) dlgProduto.showModal();
}

$("zAnt").addEventListener("click", () => irPara(zIdx - 1));
$("zProx").addEventListener("click", () => irPara(zIdx + 1));
$("zPontos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ir]");
  if (b) irPara(Number(b.dataset.ir));
});

/* deslizar o dedo (ou o mouse) na foto troca o ângulo */
let galX = null;
$("zGal").addEventListener("pointerdown", (e) => {
  if (e.target.closest("button")) return;
  galX = e.clientX;
});
$("zGal").addEventListener("pointerup", (e) => {
  if (galX === null) return;
  const dx = e.clientX - galX;
  galX = null;
  if (Math.abs(dx) > 40) irPara(zIdx + (dx < 0 ? 1 : -1));
});
$("zGal").addEventListener("pointercancel", () => { galX = null; });

/* setas do teclado trocam o ângulo (menos quando está escolhendo o tamanho) */
dlgProduto.addEventListener("keydown", (e) => {
  if (e.target.type === "radio") return;
  if (e.key === "ArrowRight") irPara(zIdx + 1);
  if (e.key === "ArrowLeft") irPara(zIdx - 1);
});

$("zAdd").addEventListener("click", () => {
  const r = $("zTam").querySelector("input[type=radio]:checked");
  const p = PRODUTOS.find((x) => x.id === zId);
  if (!p) return;
  const rc = $("zCor").querySelector("input[type=radio]:checked");
  adicionar(p.id, r ? r.value : p.t[0], rc ? rc.value : "");
  dlgProduto.close();
});
$("zFav").addEventListener("click", () => { if (zId) alternarFav(zId); });
$("zCor").addEventListener("change", (e) => { $("zCorNome").textContent = e.target.value; });
$("fecharProduto").addEventListener("click", () => dlgProduto.close());
dlgProduto.addEventListener("click", (e) => { if (e.target === dlgProduto) dlgProduto.close(); });

/* ---------- Pesquisa ---------- */
const dlgBusca = $("dlgBusca");

function buscar() {
  const termos = semAcento($("qBusca").value).split(/\s+/).filter(Boolean);
  const achou = PRODUTOS.filter((p) => {
    const txt = semAcento(p.nome + " " + p.cat);
    return termos.every((t) => txt.includes(t));
  });
  $("resBusca").innerHTML = achou.length
    ? achou.map((p) => `<li><button type="button" class="res" data-id="${esc(p.id)}">
        <span class="foto c-${corDe(p)}" aria-hidden="true">${fotoHTML(p, 0, false)}</span>
        <span><strong>${esc(p.nome)}</strong><small>${esc(p.cat)} · ${brl(p.preco)}</small></span>
      </button></li>`).join("")
    : '<li class="busca-vazio">Nenhuma peça encontrada. Tente outra palavra, como "conjunto" ou "short".</li>';
}

function abrirBusca() {
  fecharMenu();
  $("qBusca").value = "";
  buscar();
  if (!dlgBusca.open) dlgBusca.showModal();
  $("qBusca").focus();
}

$("btnBusca").addEventListener("click", abrirBusca);
$("qBusca").addEventListener("input", buscar);
$("qBusca").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const primeiro = $("resBusca").querySelector(".res");
  if (primeiro) primeiro.click();
});
$("resBusca").addEventListener("click", (e) => {
  const r = e.target.closest(".res");
  if (!r) return;
  dlgBusca.close();
  abrirProduto(r.dataset.id, null);
});
$("fecharBusca").addEventListener("click", () => dlgBusca.close());
dlgBusca.addEventListener("click", (e) => { if (e.target === dlgBusca) dlgBusca.close(); });

/* ---------- Aba de favoritos ---------- */
const dlgFav = $("dlgFav");

function renderFavs() {
  const q = $("qtdFav");
  q.textContent = favs.length;
  q.hidden = !favs.length;
  const lista = favs.map((id) => PRODUTOS.find((p) => p.id === id)).filter(Boolean);
  if (!user) {
    $("listaFav").innerHTML = '<li class="busca-vazio">Entre na sua conta para ver e salvar seus favoritos.<button type="button" class="btn btn-cheio" data-entrar>Entrar</button></li>';
    return;
  }
  $("listaFav").innerHTML = lista.length
    ? lista.map((p) => `<li class="fav-item">
        <button type="button" class="res" data-id="${esc(p.id)}">
          <span class="foto c-${corDe(p)}" aria-hidden="true">${fotoHTML(p, 0, false)}</span>
          <span><strong>${esc(p.nome)}</strong><small>${esc(p.cat)} · ${brl(p.preco)}</small></span>
        </button>
        <button type="button" class="fav fav-lista" data-desfav="${esc(p.id)}" aria-pressed="true" aria-label="Remover ${esc(p.nome)} dos favoritos">${CORACAO}</button>
      </li>`).join("")
    : '<li class="busca-vazio">Você ainda não favoritou nenhuma peça.<br>Toque no coração das peças que você amar.<a class="btn btn-cheio" href="#produtos" data-ver>Ver coleção</a></li>';
}

$("linkFavoritos").addEventListener("click", (e) => {
  e.preventDefault();
  fecharMenu();
  renderFavs();
  if (!dlgFav.open) dlgFav.showModal();
});
$("listaFav").addEventListener("click", (e) => {
  const tirar = e.target.closest("[data-desfav]");
  if (tirar) return alternarFav(tirar.dataset.desfav);
  if (e.target.closest("[data-ver]")) return dlgFav.close();
  if (e.target.closest("[data-entrar]")) {
    dlgFav.close();
    return abrirConta("entrar", "Entre na sua conta para ver seus favoritos.");
  }
  const r = e.target.closest(".res");
  if (!r) return;
  dlgFav.close();
  abrirProduto(r.dataset.id, null);
});
$("fecharFav").addEventListener("click", () => dlgFav.close());
dlgFav.addEventListener("click", (e) => { if (e.target === dlgFav) dlgFav.close(); });

/* ---------- Carrinho ---------- */
let carrinho = [];

function carregar() {
  try {
    const bruto = JSON.parse(localStorage.getItem("rn_carrinho") || "[]");
    if (!Array.isArray(bruto)) return;
    carrinho = bruto.map((i) => {
      const p = PRODUTOS.find((x) => x.id === i.id);
      const q = Math.floor(Number(i.q));
      const temCor = p && p.cores && p.cores.length;
      const okCor = !temCor || p.cores.some((c) => c.nome === i.c);
      return p && p.t.includes(i.t) && okCor && q > 0 ? { id: p.id, t: i.t, c: temCor ? i.c : "", q: Math.min(q, 10) } : null;
    }).filter(Boolean);
  } catch (e) { carrinho = []; }
}

function salvar() {
  try { localStorage.setItem("rn_carrinho", JSON.stringify(carrinho)); } catch (e) {}
  renderCarrinho();
}

function adicionar(id, t, c) {
  c = c || "";
  const i = carrinho.find((x) => x.id === id && x.t === t && (x.c || "") === c);
  if (i) i.q = Math.min(i.q + 1, 10);
  else carrinho.push({ id: id, t: t, c: c, q: 1 });
  salvar();
  toast("Adicionado à sacola");
}

const totalCarrinho = () => carrinho.reduce((s, i) => s + PRODUTOS.find((p) => p.id === i.id).preco * i.q, 0);

function renderCarrinho() {
  $("qtdCarrinho").textContent = carrinho.reduce((s, i) => s + i.q, 0);
  $("total").textContent = brl(totalCarrinho());
  const ul = $("itens");
  if (!carrinho.length) {
    ul.innerHTML = '<li class="vazio">Sua sacola está vazia. Escolha uma peça para começar.</li>';
    return;
  }
  ul.innerHTML = carrinho.map((i, n) => {
    const p = PRODUTOS.find((x) => x.id === i.id);
    return `<li>
      <div><strong>${esc(p.nome)}</strong><br><small>Tamanho ${esc(i.t)}${i.c ? " · " + esc(i.c) : ""} · ${brl(p.preco)}</small></div>
      <strong>${brl(p.preco * i.q)}</strong>
      <div class="qtd"><button type="button" data-d="${n}" aria-label="Diminuir">−</button><span>${i.q}</span><button type="button" data-u="${n}" aria-label="Aumentar">+</button></div>
      <button type="button" class="btn-link" data-r="${n}">Remover</button>
    </li>`;
  }).join("");
}

$("itens").addEventListener("click", (e) => {
  const d = e.target.dataset;
  let n;
  if (d.u !== undefined) { n = +d.u; if (carrinho[n]) carrinho[n].q = Math.min(carrinho[n].q + 1, 10); }
  else if (d.d !== undefined) { n = +d.d; if (carrinho[n] && --carrinho[n].q <= 0) carrinho.splice(n, 1); }
  else if (d.r !== undefined) { carrinho.splice(+d.r, 1); }
  else return;
  salvar();
});
$("btnLimpar").addEventListener("click", () => { carrinho = []; salvar(); });

/* ---------- Gaveta e menu ---------- */
const gaveta = $("gaveta"), fundo = $("fundo"), menu = $("menu"), btnMenu = $("btnMenu");

function abrirCarrinho() {
  fecharMenu();
  gaveta.classList.add("aberta");
  gaveta.setAttribute("aria-hidden", "false");
  fundo.hidden = false;
  $("fecharCarrinho").focus();
}
function fecharCarrinho() {
  gaveta.classList.remove("aberta");
  gaveta.setAttribute("aria-hidden", "true");
  fundo.hidden = true;
}
function fecharMenu() {
  menu.classList.remove("aberto");
  btnMenu.setAttribute("aria-expanded", "false");
  btnMenu.setAttribute("aria-label", "Abrir menu");
  document.body.classList.remove("trava");
  if (!gaveta.classList.contains("aberta")) fundo.hidden = true;
}

btnMenu.addEventListener("click", () => {
  const abrir = !menu.classList.contains("aberto");
  menu.classList.toggle("aberto", abrir);
  btnMenu.setAttribute("aria-expanded", String(abrir));
  btnMenu.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
  document.body.classList.toggle("trava", abrir);
  fundo.hidden = !abrir;
});
menu.addEventListener("click", (e) => { if (e.target.tagName === "A") fecharMenu(); });
fundo.addEventListener("click", () => { fecharCarrinho(); fecharMenu(); });
$("btnCarrinho").addEventListener("click", abrirCarrinho);
$("fecharCarrinho").addEventListener("click", fecharCarrinho);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { fecharCarrinho(); fecharMenu(); } });
/* se a tela aumentar com o menu aberto, fecha o menu */
window.addEventListener("resize", () => { if (window.innerWidth > 820) fecharMenu(); });

/* ---------- Conta: variáveis ---------- */
let auth = null, user = null, F = null, modo = "entrar";
const dlg = $("dlgConta");

function aviso(t) {
  const a = $("avisoConta");
  a.textContent = t || "";
  a.hidden = !t;
}

function definirModo(m) {
  modo = m;
  const criar = m === "criar";
  $("tituloConta").textContent = criar ? "Criar conta" : "Entrar";
  $("btnEnviar").textContent = criar ? "Criar conta" : "Entrar";
  $("abaEntrar").setAttribute("aria-selected", String(!criar));
  $("abaCriar").setAttribute("aria-selected", String(criar));
  $("nome").hidden = !criar;
  $("lblNome").hidden = !criar;
  $("nome").required = criar;
  $("senha").autocomplete = criar ? "new-password" : "current-password";
  $("btnEsqueci").hidden = criar;
  $("btnGoogle").textContent = criar ? "Criar conta com Google" : "Entrar com Google";
  aviso("");
}

function abrirConta(m, msg) {
  fecharMenu();
  definirModo(m);
  aviso(msg);
  if (!dlg.open) dlg.showModal();
}

function atualizarConta() {
  const b = $("btnConta");
  $("txtConta").textContent = user ? "Sair" : "Entrar";
  b.setAttribute("aria-label", user ? "Sair da conta" : "Entrar na conta");
  $("linkPainel").hidden = !souAdmin;
  b.title = user ? "Conectada(o) como " + (user.displayName || user.email || "") : "";
}

/* ---------- Finalizar: registra o pedido no banco de dados e abre o WhatsApp ---------- */
$("btnFinalizar").addEventListener("click", async () => {
  if (!carrinho.length) return toast("Adicione ao menos uma peça");
  if (!user) {
    fecharCarrinho();
    abrirConta("entrar", "Entre na sua conta para finalizar o pedido.");
    return;
  }
  const btn = $("btnFinalizar");
  if (btn.disabled) return;
  btn.disabled = true;
  const itens = carrinho.map((i) => {
    const p = PRODUTOS.find((x) => x.id === i.id);
    return { id: p.id, nome: p.nome, t: i.t, c: i.c || "", q: i.q, preco: p.preco };
  });
  const total = totalCarrinho();
  const nome = (user.displayName || "").slice(0, 60);
  const w = window.open("about:blank", "_blank"); /* abre já, senão o navegador bloqueia depois da espera */
  let num = "";
  if (db) {
    try {
      const id = await dbCriarPedido({ uid: user.uid, nome: nome, email: user.email || "", itens: itens, total: total, status: "novo" });
      num = id.slice(0, 6).toUpperCase();
      carrinho = [];
      salvar();
      fecharCarrinho();
    } catch (e) {}
  }
  const linhas = itens.map((i) => "• " + i.q + "x " + i.nome + " (tam. " + i.t + (i.c ? ", cor " + i.c : "") + ") - " + brl(i.preco * i.q));
  const msg = "Olá! Quero finalizar meu pedido na Claudia Fitness." + (num ? "\nPedido #" + num : "") +
    "\n\nCliente: " + nome + "\nE-mail: " + (user.email || "") + "\n\n" + linhas.join("\n") +
    "\n\nTotal: " + brl(total) + "\n\nComo faço o pagamento e qual o prazo de entrega?";
  const url = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
  btn.disabled = false;
  if (w) { try { w.opener = null; } catch (e) {} w.location.href = url; } else location.href = url;
});
$("linkContato").href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Olá! Vim pelo site da Claudia Fitness.");
$("wppFlutuante").href = $("linkContato").href;

/* ---------- Loja: mostra as peças e refaz tudo quando elas mudam ---------- */
function renderCats() {
  const cats = catsComPeca();
  $("categorias").hidden = !cats.length;
  $("cats").innerHTML = cats.map((c, i) =>
    `<a class="cat rev" href="#linha-${esc(slug(c))}" style="--d:${i * 80}ms"><span class="cat-arte" aria-hidden="true">${CATFOTOS[slug(c)] ? `<img src="${esc(CATFOTOS[slug(c)])}" alt="" loading="lazy">` : "CF"}</span><strong>${esc(c)}</strong></a>`).join("");
}

function aplicarProdutos(semEfeito) {
  PRODUTOS = TODOS.filter((p) => p.ativo !== false);
  carregar();
  carregarFavs();
  renderCats();
  renderLinhas(semEfeito);
  renderFavs();
  renderCarrinho();
  agendarRev();
}

/* ---------- Início da loja (roda antes do Firebase) ---------- */
$("ano").textContent = new Date().getFullYear();
if (location.protocol === "file:") { TODOS = PADRAO.map((p) => ({ ...p })); lojaPronta = true; }
aplicarProdutos(false);
atualizarConta();
revisar();

/* ---------- Firebase (carrega à parte; se falhar, a loja continua funcionando) ---------- */
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
let fbApp = null, db = null, FS = null;
const fbPronto = (async () => {
  try {
    if (location.protocol === "file:") return;
    const app = await import(FB + "firebase-app.js");
    const a = await import(FB + "firebase-auth.js");
    F = a;
    fbApp = app.initializeApp(firebaseConfig);
    auth = a.getAuth(fbApp);
    a.onAuthStateChanged(auth, (u) => {
      user = u;
      atualizarConta();
      carregarFavs();
      renderLinhas(true);
      renderFavs();
      verificarAdmin();
    });
  } catch (e) {}
})();
fbPronto.then(iniciarBanco);

/* ---------- Banco de dados (Firestore). As regras de segurança ficam no arquivo firestore.rules ---------- */
async function iniciarBanco() {
  try {
    if (location.protocol === "file:" || !fbApp) throw new Error("sem firebase");
    FS = await import(FB + "firebase-firestore.js");
    db = FS.getFirestore(fbApp);
    const lista = await Promise.race([dbLerProdutos(), new Promise((_, r) => setTimeout(() => r(new Error("tempo")), 9000))]);
    bancoOk = true;
    try {
      const cfg = await FS.getDoc(FS.doc(db, "config", "loja"));
      if (cfg.exists() && Array.isArray(cfg.data().categorias)) CATS = cfg.data().categorias.map(String);
      if (cfg.exists() && cfg.data().fotos && typeof cfg.data().fotos === "object") CATFOTOS = { ...cfg.data().fotos };
    } catch (e) {}
    if (lista.length) { TODOS = lista.map(norm).sort((x, y) => (x.ordem || 0) - (y.ordem || 0)); doBanco = true; }
  } catch (e) {}
  if (!doBanco) TODOS = PADRAO.map((p) => ({ ...p }));
  lojaPronta = true;
  aplicarProdutos(false);
  verificarAdmin();
}

async function dbLerProdutos() {
  const s = await FS.getDocs(FS.collection(db, "produtos"));
  return s.docs.map((d) => ({ ...d.data(), id: d.id }));
}
const paraBanco = (p) => {
  const o = { nome: p.nome, cat: p.cat, linha: p.linha === "infantil" ? "infantil" : "fitness", preco: p.preco, t: p.t, cores: p.cores || [], fotos: p.fotos || [],
    ativo: p.ativo !== false, ordem: p.ordem || Date.now(), cor: p.cor || "rosa" };
  if (p.angulos) o.angulos = p.angulos;
  return o;
};
async function dbSalvarProduto(p) { await FS.setDoc(FS.doc(db, "produtos", p.id), paraBanco(p)); }
async function dbSalvarCats(lista, fotos) { await FS.setDoc(FS.doc(db, "config", "loja"), { categorias: lista, fotos: fotos || CATFOTOS }); }
async function dbExcluirProduto(id) { await FS.deleteDoc(FS.doc(db, "produtos", id)); }
async function dbCriarPedido(d) {
  const r = await FS.addDoc(FS.collection(db, "pedidos"), { ...d, criado: FS.serverTimestamp() });
  return r.id;
}
async function dbLerPedidos() {
  const s = await FS.getDocs(FS.query(FS.collection(db, "pedidos"), FS.orderBy("criado", "desc"), FS.limit(50)));
  return s.docs.map((d) => ({ ...d.data(), id: d.id }));
}
async function dbStatusPedido(id, status) { await FS.updateDoc(FS.doc(db, "pedidos", id), { status: status }); }

/* quem é a dona: a conta que tem um documento em "admins" com o seu ID (criado à mão no Firebase) */
async function verificarAdmin() {
  souAdmin = false;
  if (user && db) {
    try { souAdmin = (await FS.getDoc(FS.doc(db, "admins", user.uid))).exists(); } catch (e) {}
  }
  atualizarConta();
}

async function pronto() {
  await fbPronto;
  if (auth) return true;
  aviso(location.protocol === "file:"
    ? "Para entrar, abra o site pelo endereço publicado (https://) ou por localhost, não pelo arquivo no computador."
    : "Não foi possível conectar ao login agora. Recarregue a página e tente de novo.");
  return false;
}

const ERROS = {
  "auth/invalid-email": "E-mail inválido.",
  "auth/user-not-found": "Não existe conta com este e-mail. Use a aba Criar conta.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/invalid-credential": "E-mail ou senha incorretos. Se ainda não tem conta, use a aba Criar conta.",
  "auth/email-already-in-use": "Este e-mail já tem conta. Use a aba Entrar.",
  "auth/weak-password": "Senha fraca. Use ao menos 8 caracteres.",
  "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  "auth/network-request-failed": "Sem conexão. Verifique sua internet.",
  "auth/popup-closed-by-user": "Login com Google cancelado.",
  "auth/popup-blocked": "O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.",
  "auth/unauthorized-domain": "Este endereço não está autorizado no Firebase. Veja Authentication > Settings > Authorized domains."
};
const msgErro = (e) => ERROS[e && e.code] || "Não foi possível concluir. Tente novamente.";
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

$("abaEntrar").addEventListener("click", () => definirModo("entrar"));
$("abaCriar").addEventListener("click", () => definirModo("criar"));
$("fecharConta").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

$("formConta").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!(await pronto())) return;
  const email = $("email").value.trim(), senha = $("senha").value, nome = $("nome").value.trim();
  if (!emailOk(email)) return aviso("Digite um e-mail válido.");
  if (modo === "criar") {
    if (nome.length < 2) return aviso("Digite seu nome.");
    if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha)) return aviso("A senha precisa de 8 caracteres, com letras e números.");
  } else if (!senha) return aviso("Digite sua senha.");
  const btn = $("btnEnviar");
  btn.disabled = true;
  try {
    if (modo === "criar") {
      const c = await F.createUserWithEmailAndPassword(auth, email, senha);
      await F.updateProfile(c.user, { displayName: nome });
      user = c.user;
      atualizarConta();
    } else {
      await F.signInWithEmailAndPassword(auth, email, senha);
    }
    $("formConta").reset();
    dlg.close();
    toast("Tudo certo! Você está logada(o).");
  } catch (err) { aviso(msgErro(err)); }
  finally { btn.disabled = false; }
});

/* Google: na aba Entrar, só entra quem já tem conta.
   Se a conta Google ainda não foi cadastrada, ela é apagada na hora e pedimos para criar. */
$("btnGoogle").addEventListener("click", async () => {
  if (!(await pronto())) return;
  const criando = modo === "criar";
  try {
    const r = await F.signInWithPopup(auth, new F.GoogleAuthProvider());
    const info = F.getAdditionalUserInfo(r);
    const nova = !!(info && info.isNewUser);
    if (!criando && nova) {
      try { await r.user.delete(); } catch (e) { await F.signOut(auth); }
      user = null;
      atualizarConta();
      definirModo("criar");
      aviso("Esta conta Google ainda não foi cadastrada. Para criar, toque em \"Criar conta com Google\".");
      return;
    }
    dlg.close();
    if (criando && nova) toast("Conta criada com Google!");
    else if (criando) toast("Você já tinha conta. Login feito!");
    else toast("Login com Google feito!");
  } catch (err) { aviso(msgErro(err)); }
});

$("btnEsqueci").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!emailOk(email)) return aviso("Digite seu e-mail acima para receber o link de nova senha.");
  if (!(await pronto())) return;
  try { await F.sendPasswordResetEmail(auth, email); } catch (e) {}
  aviso("Se este e-mail tiver conta, enviamos um link para criar nova senha.");
});

$("btnConta").addEventListener("click", async () => {
  if (user && auth) { await F.signOut(auth); toast("Você saiu da conta."); }
  else abrirConta("entrar");
});

/* ---------- Painel da dona (a segurança de verdade está nas regras do Firebase, não aqui) ---------- */
const dlgAdmin = $("dlgAdmin"), admEl = $("admConteudo");
const STATUS = [["novo", "Novo"], ["confirmado", "Confirmado"], ["enviado", "Enviado"], ["entregue", "Entregue"], ["cancelado", "Cancelado"]];
let adm = { aba: "produtos", ed: null };

function admAviso(t) {
  const a = $("admAviso");
  a.textContent = t || "";
  a.hidden = !t;
}

function abrirAdmin() {
  if (!souAdmin) return;
  adm = { aba: "produtos", ed: null };
  admAviso("");
  admRender();
  if (!dlgAdmin.open) dlgAdmin.showModal();
}

function admRender() {
  $("abaProdutos").setAttribute("aria-selected", String(adm.aba === "produtos"));
  $("abaPedidos").setAttribute("aria-selected", String(adm.aba === "pedidos"));
  $("abaCategorias").setAttribute("aria-selected", String(adm.aba === "categorias"));
  if (!souAdmin) { admEl.innerHTML = '<p class="aviso">Acesso restrito à dona da loja.</p>'; return; }
  if (adm.aba === "categorias") { admEl.innerHTML = admCatsHTML(); return; }
  if (adm.aba === "pedidos") return;
  admEl.innerHTML = adm.ed ? admFormHTML() : admListaHTML();
}

function admListaHTML() {
  if (!doBanco) {
    return '<p class="aviso">' + (bancoOk
      ? "Sua loja ainda mostra peças de exemplo. Importe-as para editar (e excluir as que não quiser) ou cadastre sua primeira peça: os exemplos saem da loja."
      : "Sem conexão com o banco de dados. Recarregue a página.") + "</p>" +
      (bancoOk ? '<div class="adm-topo"><button type="button" class="btn" data-novo>Nova peça</button><button type="button" class="btn btn-claro" data-importar>Importar exemplos</button></div>' : "");
  }
  return '<div class="adm-topo"><button type="button" class="btn" data-novo>Nova peça</button></div><ul class="adm-lista">' +
    TODOS.map((p) => `<li class="adm-item" data-id="${esc(p.id)}">
      <span class="foto c-${corDe(p)} adm-foto" aria-hidden="true">${fotoHTML(p, 0, false)}</span>
      <span class="adm-nome"><strong>${esc(p.nome)}</strong><small>${esc(p.cat)}${ehKids(p) ? " · infantil" : ""}${p.ativo === false ? " · oculta" : ""}</small></span>
      <span class="adm-preco"><input type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.preco)}" aria-label="Preço de ${esc(p.nome)}" data-preco><button type="button" class="btn btn-claro" data-salvarpreco>Salvar preço</button></span>
      <span class="adm-acoes"><button type="button" class="btn-link" data-editar>Editar</button><button type="button" class="btn-link" data-excluir>Excluir</button></span>
    </li>`).join("") + "</ul>";
}

function admCatsHTML() {
  const l = catsLoja();
  return '<p class="aviso">Estas são as seções de "Compre por categoria" da moda fitness. Você pode colocar uma foto em cada uma. Cada seção aparece na loja quando tem ao menos uma peça. A moda infantil tem uma seção própria (escolha "Moda infantil feminina" ao cadastrar a peça).</p>' +
    '<div class="adm-linha"><input type="text" id="admNovaCat" maxlength="30" placeholder="Nova categoria" aria-label="Nova categoria"><button type="button" class="btn btn-claro" data-catadd>Adicionar</button></div>' +
    (l.length ? '<ul class="adm-lista adm-cats">' + l.map((c, i) => {
      const n = TODOS.filter((p) => !ehKids(p) && mesmaCat(p.cat, c)).length;
      const ft = CATFOTOS[slug(c)];
      return `<li class="adm-cat"><span class="adm-cat-foto">${ft ? `<img src="${esc(ft)}" alt="">` : "CF"}</span><span class="adm-nome"><strong>${esc(c)}</strong><small>${n} ${n === 1 ? "peça" : "peças"}</small></span>
        <span class="adm-acoes"><label class="btn-link adm-catfoto">${ft ? "Trocar foto" : "Adicionar foto"}<input type="file" accept="image/*" data-catfoto="${i}" hidden></label>${ft ? `<button type="button" class="btn-link" data-catfotorm="${i}">Tirar foto</button>` : ""}<button type="button" class="btn-link" data-catup="${i}" aria-label="Subir ${esc(c)}" ${i === 0 ? "disabled" : ""}>&uarr;</button><button type="button" class="btn-link" data-catdown="${i}" aria-label="Descer ${esc(c)}" ${i === l.length - 1 ? "disabled" : ""}>&darr;</button><button type="button" class="btn-link" data-catrm="${i}">Remover</button></span></li>`;
    }).join("") + "</ul>" : '<p class="busca-vazio">Nenhuma categoria. Adicione a primeira.</p>');
}

async function admSalvarCats(lista, msg, fotos) {
  try {
    if (!db) throw new Error("sem banco");
    fotos = fotos || CATFOTOS;
    await dbSalvarCats(lista, fotos);
    CATS = lista;
    CATFOTOS = fotos;
    aplicarProdutos(true);
    admRender();
    admAviso(msg);
  } catch (err) { admAviso("Não foi possível salvar. Confira sua conexão e se as regras novas do banco de dados foram publicadas."); }
}

function admCatAdd() {
  const v = $("admNovaCat").value.trim().replace(/\s+/g, " ");
  if (v.length < 2) return admAviso("Digite o nome da categoria.");
  const l = catsLoja();
  if (l.some((c) => mesmaCat(c, v))) return admAviso("Esta categoria já existe.");
  if (l.length >= 12) return admAviso("Limite de 12 categorias.");
  admSalvarCats(l.concat(v), "Categoria adicionada.");
}

function admFormHTML() {
  const e = adm.ed;
  const kids = e.linha === "infantil";
  const todas = kids ? TODOS.filter(ehKids).map((p) => p.cat) : catsLoja().concat(TODOS.filter((p) => !ehKids(p)).map((p) => p.cat));
  const cats = [...new Set(todas.length ? todas : kids ? ["Vestidos", "Conjuntos", "Macacões"] : ["Conjuntos", "Blusas", "Shorts"])];
  const tams = [...new Set(TAM.concat(e.t))];
  return `<form id="admForm" class="adm-form" novalidate>
    <label for="admNome">Nome da peça</label>
    <input id="admNome" type="text" maxlength="80" value="${esc(e.nome)}" data-f="nome">
    <label for="admLinha">Seção da loja</label>
    <select id="admLinha" data-f="linha"><option value="fitness" ${kids ? "" : "selected"}>Moda fitness</option><option value="infantil" ${kids ? "selected" : ""}>Moda infantil feminina</option></select>
    <label for="admCat">Categoria</label>
    <input id="admCat" type="text" maxlength="30" list="admCats" value="${esc(e.cat)}" data-f="cat">
    <datalist id="admCats">${cats.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
    <label for="admPreco">Preço (R$)</label>
    <input id="admPreco" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(e.preco)}" data-f="preco">
    <p class="zrot">Tamanhos</p>
    <div class="tamanhos">${tams.map((t) => `<label><input type="checkbox" value="${esc(t)}" data-tam ${e.t.includes(t) ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
    <div class="adm-linha"><input type="text" id="admNovoTam" maxlength="8" placeholder="Outro tamanho (ex.: 38)" aria-label="Outro tamanho"><button type="button" class="btn btn-claro" data-addtam>Adicionar</button></div>
    <p class="zrot">Cores (opcional)</p>
    ${e.cores.map((c, i) => `<div class="adm-cor"><input type="color" value="${hexOk(c.hex) ? c.hex : "#cccccc"}" data-cor-hex="${i}" aria-label="Escolher a cor"><input type="text" maxlength="24" value="${esc(c.nome)}" placeholder="Nome da cor" data-cor-nome="${i}" aria-label="Nome da cor"><button type="button" class="btn-link" data-rmcor="${i}">Remover</button></div>`).join("")}
    <div><button type="button" class="btn btn-claro" data-addcor>Adicionar cor</button></div>
    <p class="zrot">Fotos (a primeira é a capa)</p>
    <div class="adm-fotos">${e.fotos.map((f, i) => `<div class="adm-foto-item"><img src="${esc(f)}" alt="Foto ${i + 1}"><div><button type="button" data-capa="${i}" ${i === 0 ? "hidden" : ""}>Capa</button><button type="button" data-rmfoto="${i}" aria-label="Remover foto ${i + 1}">&times;</button></div></div>`).join("")}</div>
    <label class="btn btn-claro adm-up">Adicionar fotos<input type="file" accept="image/*" multiple id="admFotos" hidden></label>
    <label class="adm-check"><input type="checkbox" data-f="ativo" ${e.ativo ? "checked" : ""}> Visível na loja</label>
    <div class="adm-fim"><button class="btn" type="submit" id="admSalvar">Salvar peça</button><button class="btn btn-claro" type="button" data-cancelar>Cancelar</button></div>
  </form>`;
}

/* reduz a foto para caber no banco de dados (máx. 900 px) */
function comprimir(file, max, q) {
  return new Promise((ok, erro) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, (max || 900) / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      ok(c.toDataURL("image/jpeg", q || 0.78));
    };
    img.onerror = () => { URL.revokeObjectURL(u); erro(new Error("foto")); };
    img.src = u;
  });
}

async function admSalvar() {
  const e = adm.ed;
  const nome = e.nome.trim(), cat = e.cat.trim(), preco = Number(String(e.preco).replace(",", "."));
  if (nome.length < 2) return admAviso("Digite o nome da peça.");
  if (!cat) return admAviso("Digite a categoria.");
  if (!isFinite(preco) || preco <= 0 || preco > 100000) return admAviso("Digite um preço válido.");
  if (!e.t.length) return admAviso("Escolha ao menos um tamanho.");
  const nomes = e.cores.map((c) => c.nome.trim().toLowerCase());
  if (nomes.some((n) => !n) || new Set(nomes).size !== nomes.length) return admAviso("Dê um nome diferente para cada cor.");
  if (e.fotos.join("").length > 900000) return admAviso("As fotos ficaram pesadas. Remova algumas.");
  const p = { id: e.id || "p" + Date.now().toString(36), nome: nome, cat: cat, linha: e.linha === "infantil" ? "infantil" : "fitness", preco: Math.round(preco * 100) / 100, t: e.t,
    cores: e.cores.map((c) => ({ nome: c.nome.trim(), hex: c.hex })), fotos: e.fotos, ativo: e.ativo,
    ordem: e.ordem || Date.now(), cor: e.cor || "rosa" };
  if (e.angulos && JSON.stringify(e.fotos) === e.fotosOrig) p.angulos = e.angulos;
  const btn = $("admSalvar");
  btn.disabled = true;
  try {
    await dbSalvarProduto(p);
    /* categoria nova (ou trocada) entra sozinha em "Compre por categoria" */
    if (Array.isArray(CATS) && p.linha !== "infantil" && CATS.length < 12 && (e.catOrig === undefined || !mesmaCat(e.catOrig, cat)) && !CATS.some((c) => mesmaCat(c, cat))) {
      try { const nl = CATS.concat(cat); await dbSalvarCats(nl); CATS = nl; } catch (x) {}
    }
    if (!doBanco) TODOS = [];
    const i = TODOS.findIndex((x) => x.id === p.id);
    if (i >= 0) TODOS[i] = p; else TODOS.push(p);
    doBanco = true;
    adm.ed = null;
    aplicarProdutos(true);
    admRender();
    admAviso("Peça salva.");
  } catch (err) {
    btn.disabled = false;
    admAviso("Não foi possível salvar. Confira sua conexão e as regras do banco de dados.");
  }
}

async function admCarregarPedidos() {
  admEl.innerHTML = '<p class="vazio">Carregando pedidos…</p>';
  try {
    const ped = await dbLerPedidos();
    admEl.innerHTML = ped.length ? '<ul class="adm-lista">' + ped.map((o) => `<li class="adm-ped" data-id="${esc(o.id)}">
      <div><strong>#${esc(o.id.slice(0, 6).toUpperCase())}</strong> · ${esc(o.criado && o.criado.toDate ? o.criado.toDate().toLocaleString("pt-BR") : "")}</div>
      <div>${esc(o.nome || "")} · ${esc(o.email || "")}</div>
      <ul>${(o.itens || []).map((i) => `<li>${esc(i.q)}x ${esc(i.nome)} (${esc(i.t)}${i.c ? ", " + esc(i.c) : ""})</li>`).join("")}</ul>
      <div><strong>${brl(Number(o.total) || 0)}</strong><select data-status aria-label="Situação do pedido">${STATUS.map((s) => `<option value="${s[0]}" ${o.status === s[0] ? "selected" : ""}>${s[1]}</option>`).join("")}</select></div>
    </li>`).join("") + "</ul>" : '<p class="busca-vazio">Nenhum pedido ainda.</p>';
  } catch (e) {
    admEl.innerHTML = '<p class="aviso">Não foi possível carregar os pedidos. Confira as regras do banco de dados.</p>';
  }
}

$("linkPainel").addEventListener("click", (e) => { e.preventDefault(); fecharMenu(); abrirAdmin(); });
$("fecharAdmin").addEventListener("click", () => dlgAdmin.close());
$("abaProdutos").addEventListener("click", () => { adm.aba = "produtos"; adm.ed = null; admAviso(""); admRender(); });
$("abaCategorias").addEventListener("click", () => { adm.aba = "categorias"; adm.ed = null; admAviso(""); admRender(); });
$("abaPedidos").addEventListener("click", () => { adm.aba = "pedidos"; adm.ed = null; admAviso(""); admRender(); admCarregarPedidos(); });

admEl.addEventListener("input", (e) => {
  const t = e.target, ed = adm.ed;
  if (!ed) return;
  if (t.dataset.f === "ativo") ed.ativo = t.checked;
  else if (t.dataset.f) ed[t.dataset.f] = t.value;
  else if (t.dataset.corNome !== undefined) ed.cores[+t.dataset.corNome].nome = t.value;
  else if (t.dataset.corHex !== undefined) ed.cores[+t.dataset.corHex].hex = t.value;
  else if (t.dataset.tam !== undefined) ed.t = [...admEl.querySelectorAll("[data-tam]:checked")].map((x) => x.value);
});

admEl.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.dataset.catfoto !== undefined) {
    const f = t.files[0], l = catsLoja(), c = l[+t.dataset.catfoto];
    if (!f || c === undefined) return;
    admAviso("Preparando a foto…");
    try {
      const url = await comprimir(f, 500, 0.75);
      return admSalvarCats(l, "Foto da categoria salva.", { ...CATFOTOS, [slug(c)]: url });
    } catch (x) { return admAviso("Não foi possível usar esta foto."); }
  }
  if (t.dataset.f === "linha" && adm.ed) { adm.ed.linha = t.value; return admRender(); }
  if (t.dataset.status !== undefined) {
    try { await dbStatusPedido(t.closest("[data-id]").dataset.id, t.value); admAviso("Situação do pedido atualizada."); }
    catch (err) { admAviso("Não foi possível atualizar o pedido."); }
  }
  if (t.id === "admFotos" && adm.ed) {
    const arq = [...t.files], lim = 8 - adm.ed.fotos.length;
    if (!arq.length) return;
    admAviso("Preparando as fotos…");
    for (const f of arq.slice(0, lim)) { try { adm.ed.fotos.push(await comprimir(f)); } catch (x) {} }
    admRender();
    admAviso(arq.length > lim ? "Limite de 8 fotos por peça." : "");
  }
});

admEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "admNovaCat") { e.preventDefault(); admCatAdd(); }
});

admEl.addEventListener("submit", (e) => { e.preventDefault(); if (adm.ed) admSalvar(); });

admEl.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b || !souAdmin) return;
  const d = b.dataset, li = b.closest("[data-id]"), ed = adm.ed;
  const p = li ? TODOS.find((x) => x.id === li.dataset.id) : null;
  admAviso("");
  if (d.catadd !== undefined) return admCatAdd();
  if (d.catup !== undefined || d.catdown !== undefined) {
    const l = catsLoja(), i = +(d.catup !== undefined ? d.catup : d.catdown), k = d.catup !== undefined ? i - 1 : i + 1;
    if (!l[i] || !l[k]) return;
    [l[i], l[k]] = [l[k], l[i]];
    return admSalvarCats(l, "Ordem atualizada.");
  }
  if (d.catfotorm !== undefined) {
    const l = catsLoja(), c = l[+d.catfotorm], f = { ...CATFOTOS };
    if (c === undefined) return;
    delete f[slug(c)];
    return admSalvarCats(l, "Foto removida.", f);
  }
  if (d.catrm !== undefined) {
    const l = catsLoja(), c = l[+d.catrm];
    if (c === undefined) return;
    const n = TODOS.filter((p) => !ehKids(p) && mesmaCat(p.cat, c)).length;
    if (!confirm("Remover a seção \"" + c + "\"?" + (n ? " As " + n + " peça(s) continuam na loja, em Destaques." : ""))) return;
    const f = { ...CATFOTOS };
    delete f[slug(c)];
    return admSalvarCats(l.filter((_, i) => i !== +d.catrm), "Categoria removida.", f);
  }
  if (d.novo !== undefined) { adm.ed = { id: null, nome: "", cat: "", linha: "fitness", preco: "", t: ["PP", "P", "M", "G", "GG"], cores: [], fotos: [], ativo: true }; return admRender(); }
  if (d.editar !== undefined && p) {
    adm.ed = { ...JSON.parse(JSON.stringify(p)), preco: String(p.preco), fotosOrig: JSON.stringify(p.fotos || []), catOrig: p.cat };
    adm.ed.cores = adm.ed.cores || [];
    adm.ed.fotos = adm.ed.fotos || [];
    adm.ed.ativo = p.ativo !== false;
    return admRender();
  }
  if (d.cancelar !== undefined) { adm.ed = null; return admRender(); }
  if (d.salvarpreco !== undefined && p) {
    const v = Number(li.querySelector("[data-preco]").value);
    if (!isFinite(v) || v <= 0 || v > 100000) return admAviso("Digite um preço válido.");
    try {
      const novo = { ...p, preco: Math.round(v * 100) / 100 };
      await dbSalvarProduto(novo);
      TODOS[TODOS.indexOf(p)] = novo;
      aplicarProdutos(true);
      admRender();
      admAviso("Preço salvo.");
    } catch (err) { admAviso("Não foi possível salvar o preço."); }
    return;
  }
  if (d.excluir !== undefined && p) {
    if (TODOS.length < 2) return admAviso("Deixe ao menos uma peça cadastrada. Para esconder, desmarque \"Visível na loja\".");
    if (!confirm("Excluir \"" + p.nome + "\" da loja?")) return;
    try {
      await dbExcluirProduto(p.id);
      TODOS = TODOS.filter((x) => x !== p);
      aplicarProdutos(true);
      admRender();
      admAviso("Peça excluída.");
    } catch (err) { admAviso("Não foi possível excluir."); }
    return;
  }
  if (d.importar !== undefined) {
    try {
      await Promise.all(PADRAO.map((x, n) => dbSalvarProduto({ ...x, ordem: n + 1 })));
      TODOS = PADRAO.map((x, n) => ({ ...x, ordem: n + 1 }));
      doBanco = true;
      aplicarProdutos(true);
      admRender();
      admAviso("Peças importadas. Agora você pode editar ou excluir.");
    } catch (err) { admAviso("Não foi possível importar. Confira as regras do banco de dados."); }
    return;
  }
  if (!ed) return;
  if (d.addtam !== undefined) {
    const v = $("admNovoTam").value.trim().toUpperCase();
    if (v && !ed.t.includes(v)) ed.t.push(v);
    return admRender();
  }
  if (d.addcor !== undefined) { ed.cores.push({ nome: "", hex: "#c8a98f" }); return admRender(); }
  if (d.rmcor !== undefined) { ed.cores.splice(+d.rmcor, 1); return admRender(); }
  if (d.capa !== undefined) { ed.fotos.unshift(ed.fotos.splice(+d.capa, 1)[0]); return admRender(); }
  if (d.rmfoto !== undefined) { ed.fotos.splice(+d.rmfoto, 1); return admRender(); }
});
// fim
