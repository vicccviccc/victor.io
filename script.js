"use strict";
// Busca local: não consulta serviços externos nem envia dados.
const lista = document.querySelector(".faixas");
const faixas = [...lista.querySelectorAll(".faixa")];
const busca = document.querySelector("#busca");
const genero = document.querySelector("#genero");
const ordem = document.querySelector("#ordem");
const resultado = document.querySelector("#resultado");
const vazio = document.querySelector(".sem-faixas");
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
    ordenadas.forEach(faixa => {
        const corresponde = normalizar(faixa.querySelector(".faixa-info").textContent).includes(termo) && (!genero.value || faixa.dataset.genre === genero.value);
        faixa.hidden = !corresponde;
        if (corresponde) quantidade++;
        lista.append(faixa);
    });
    resultado.textContent = quantidade + (quantidade === 1 ? " faixa encontrada" : " faixas encontradas");
    vazio.hidden = quantidade !== 0;
}
busca.addEventListener("input",filtrar);
genero.addEventListener("change",filtrar);
ordem.addEventListener("change",filtrar);
document.querySelector("#limpar").addEventListener("click",() => {busca.value="";genero.value="";ordem.value="original";filtrar();busca.focus();});
document.querySelector(".filtros").hidden = false;
resultado.hidden = false;
filtrar();
