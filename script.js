"use strict";
// Busca local: não consulta serviços externos nem envia dados.
// Capas externas podem ficar indisponíveis: usa uma arte local neutra.
function capaReserva(img){
    const falhou=()=>{if(!img.dataset.reserva){img.dataset.reserva="true";img.src="assets/disco.svg";}};
    img.addEventListener("error",falhou);
    if(img.complete&&!img.naturalWidth) falhou();
}
document.querySelectorAll(".faixa img,.capa-encarte img").forEach(capaReserva);
const lista = document.querySelector(".faixas");
const faixas = [...lista.querySelectorAll(".faixa")];
const busca = document.querySelector("#busca");
const genero = document.querySelector("#genero");
const ordem = document.querySelector("#ordem");
const resultado = document.querySelector("#resultado");
const vazio = document.querySelector(".sem-faixas");
const soFavoritos = document.querySelector("#so-favoritos");
let favoritos = new Set();
try {const salvos = JSON.parse(localStorage.getItem("victor-favoritas") || "[]");if(Array.isArray(salvos)) favoritos = new Set(salvos.filter(id=>faixas.some(f=>f.dataset.track===id)));} catch (_) {}
function atualizarFavoritos(){
    faixas.forEach(faixa=>{
        const botao=faixa.querySelector(".favoritar");
        const ativa=favoritos.has(faixa.dataset.track);
        botao.setAttribute("aria-pressed",String(ativa));
        botao.setAttribute("aria-label",(ativa?"Remover dos favoritos: ":"Favoritar: ")+faixa.querySelector(".faixa-titulo").textContent);
        botao.firstElementChild.textContent=ativa?"♥":"♡";
    });
}
const normalizar = texto => texto.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function filtrar() {
    const termo = normalizar(busca.value);
    let quantidade = 0;
    const ordenadas = [...faixas].sort((a,b) => {
        if (ordem.value === "nome") return a.querySelector(".faixa-titulo").textContent.localeCompare(b.querySelector(".faixa-titulo").textContent,"pt-BR");
        if (ordem.value === "artista") return a.querySelector(".faixa-info>span").textContent.localeCompare(b.querySelector(".faixa-info>span").textContent,"pt-BR");
        if (ordem.value === "antiga") return Number(a.dataset.year)-Number(b.dataset.year);
        if (ordem.value === "recente") return Number(b.dataset.year)-Number(a.dataset.year);
        return faixas.indexOf(a)-faixas.indexOf(b);
    });
    const foco = document.activeElement;
    const mudouOrdem = ordenadas.some((faixa,i)=>lista.children[i]!==faixa);
    ordenadas.forEach(faixa => {
        const corresponde = normalizar(faixa.querySelector(".faixa-info").textContent).includes(termo) && (!genero.value || faixa.dataset.genre === genero.value) && (!soFavoritos.checked || favoritos.has(faixa.dataset.track));
        faixa.hidden = !corresponde;
        if (corresponde) quantidade++;
        if(mudouOrdem) lista.append(faixa);
    });
    if(mudouOrdem && foco instanceof HTMLElement && lista.contains(foco) && !foco.closest("[hidden]")) foco.focus({preventScroll:true});
    resultado.textContent = quantidade + (quantidade === 1 ? " faixa encontrada" : " faixas encontradas");
    vazio.hidden = quantidade !== 0;
}
busca.addEventListener("input",filtrar);
genero.addEventListener("change",filtrar);
ordem.addEventListener("change",filtrar);
document.querySelector("#limpar").addEventListener("click",() => {busca.value="";genero.value="";ordem.value="original";soFavoritos.checked=false;filtrar();busca.focus();});
document.querySelector(".filtros").hidden = false;
resultado.hidden = false;
filtrar();

soFavoritos.addEventListener("change",filtrar);
document.querySelector(".favoritos-filtro").hidden=false;
faixas.forEach(faixa=>{
    const botao=faixa.querySelector(".favoritar");
    botao.hidden=false;
    botao.addEventListener("click",()=>{
        const id=faixa.dataset.track;
        if(favoritos.has(id)) favoritos.delete(id);else favoritos.add(id);
        try{localStorage.setItem("victor-favoritas",JSON.stringify([...favoritos]));}catch(_){}
        atualizarFavoritos();filtrar();
        if(faixa.hidden) soFavoritos.focus();
    });
});
atualizarFavoritos();

const girar=document.querySelector(".girar-disco");
const disco=document.querySelector(".disco");
girar.hidden=false;
girar.addEventListener("click",()=>{
    const girando=disco.classList.toggle("girando");
    girar.setAttribute("aria-pressed",String(girando));
    girar.textContent=girando?"Parar disco":"Girar disco";
});

const proxima=document.querySelector(".proxima-faixa");
const discoFaixa=document.querySelector(".disco-faixa");
const selo=document.querySelector(".selo-disco");
let selecionada=-1;
function selecionarCapa(indice){
    selecionada=(indice+faixas.length)%faixas.length;
    const faixa=faixas[selecionada];
    const arte=faixa.querySelector("img");
    const img=document.createElement("img");
    img.alt="";img.width=120;img.height=120;img.src=arte.src;capaReserva(img);
    selo.replaceChildren(img);
    discoFaixa.textContent=faixa.querySelector(".faixa-titulo").textContent+" / "+faixa.querySelector(".faixa-info>span").textContent;
    discoFaixa.hidden=false;
    const encarte=document.getElementById(faixa.dataset.track);
    document.documentElement.style.setProperty("--accent",encarte.style.getPropertyValue("--faixa-cor"));
    faixas.forEach(f=>f.classList.toggle("faixa-selecionada",f===faixa));
}
proxima.hidden=false;
proxima.addEventListener("click",()=>selecionarCapa(selecionada+1));
faixas.forEach((faixa,i)=>{
    faixa.querySelector(".faixa-titulo").addEventListener("click",()=>selecionarCapa(i));
});

const movimento=document.querySelector(".movimento");
const sistema=matchMedia("(prefers-reduced-motion: reduce)");
let pausa=false;
try{pausa=localStorage.getItem("victor-movimento")==="pausado";}catch(_){}
function atualizarMovimento(){
    const reduzir=pausa||sistema.matches;
    document.documentElement.classList.toggle("sem-movimento",reduzir);
    movimento.setAttribute("aria-pressed",String(reduzir));
    movimento.textContent=sistema.matches?"Movimento reduzido":pausa?"Retomar animações":"Pausar animações";
    movimento.disabled=sistema.matches;
    girar.disabled=reduzir;
    if(reduzir){disco.classList.remove("girando");girar.setAttribute("aria-pressed","false");girar.textContent="Girar disco";}
}
movimento.hidden=false;
movimento.addEventListener("click",()=>{pausa=!pausa;try{localStorage.setItem("victor-movimento",pausa?"pausado":"ativo");}catch(_){}atualizarMovimento();});
sistema.addEventListener?.("change",atualizarMovimento);
atualizarMovimento();

if("IntersectionObserver" in window){
    const observador=new IntersectionObserver(registros=>{
        registros.forEach(r=>{if(r.isIntersecting){if(!pausa&&!sistema.matches)r.target.classList.add("revelado");observador.unobserve(r.target);}});
    },{threshold:.1});
    document.querySelectorAll(".secao-cab,.encarte,.tabela-scroll").forEach(el=>observador.observe(el));
}

const barra=document.querySelector(".progresso span");
const topo=document.querySelector(".topo");
const navLinks=[...topo.querySelectorAll("nav a")];
let frame=0;
function progresso(){
    frame=0;
    const max=document.documentElement.scrollHeight-innerHeight;
    barra.style.transform="scaleX("+(max>0?Math.min(1,Math.max(0,scrollY/max)):0)+")";
    let atual=null;
    for(const link of navLinks){const secao=document.querySelector(link.getAttribute("href"));if(secao.getBoundingClientRect().top<=topo.offsetHeight+30)atual=link;}
    navLinks.forEach(link=>{if(link===atual)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");});
}
function agendar(){if(!frame)frame=requestAnimationFrame(progresso);}
addEventListener("scroll",agendar,{passive:true});addEventListener("resize",agendar,{passive:true});addEventListener("load",agendar);agendar();
