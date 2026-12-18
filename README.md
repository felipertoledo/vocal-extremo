# Curso de vocal extremo

Curso interativo, em português, sobre vocal extremo: como a distorção é produzida, como achar cada som (fry scream, false cord, guturais, agudos, efeitos) e como treinar sem machucar a laringe.

**Site:** https://felipertoledo.github.io/vocal-extremo/

## O que tem

- **37 aulas em 11 módulos**: anatomia e física do grito, respiração e apoio, voz limpa, as duas fundações (fry e false cord), graves, agudos, dicção em português, os estilos de Ratos de Porão, Hatebreed, Sepultura, Suicide Silence, Lorna Shore e Slaughter to Prevail, efeitos, saúde vocal e prática de palco.
- **Selo de certeza em cada afirmação**: LAB (medido em laboratório), CLÍNICA (revisão, diretriz ou estudo clínico), OFÍCIO (consenso de professores e vocalistas) e OUVIDO (leitura de ouvido). As 49 referências estão numeradas, e os artigos científicos trazem o DOI.
- **Treino guiado de 12 semanas**: dez roteiros com cronômetro, sinais sonoros, metrônomo e leitura das instruções em voz alta.
- **Ferramentas**: checagem vocal antes e depois do treino, diário, respiração guiada, cronômetro de fonação (tempo máximo e relação s/z), metrônomo de sílabas, laringe interativa, laboratório de timbre (sintetizador de fonte e filtro) e espelho de voz (espectrograma pelo microfone ou de um arquivo).
- **Funciona offline e instala como aplicativo** depois da primeira visita.

## Avisos

- É material educativo. Não substitui avaliação de laringologista ou fonoaudiólogo, nem aula com professor. Dor, rouquidão que não passa ou perda súbita da voz pedem exame, como a aula "Sinais de parada" explica.
- Os sons da laringe interativa e do laboratório são **modelos sintéticos** para ouvir o princípio. Não são vozes reais. As demonstrações reais estão nos links da página "Escuta guiada e vídeos".
- A pesquisa bibliográfica foi fechada em dezembro de 2026.

## Privacidade

O site não tem servidor, conta, cookies nem medição de audiência, e não carrega nada de outros endereços ao abrir. Progresso, diário e medidas ficam no armazenamento local do navegador de quem usa. O áudio do microfone é analisado no próprio aparelho e não é gravado nem enviado. O vídeo incorporado só é pedido ao YouTube quando a pessoa aperta para tocar, e os links para outras fontes só abrem quando clicados.

## Estrutura

```
index.html            página gerada (não edite à mão)
sw.js                 service worker gerado (uso offline)
manifest.webmanifest  dados para instalar como aplicativo
fontes/               fontes servidas pelo próprio site, com as licenças
icons/                ícones
build.py              monta index.html e sw.js a partir de src/
src/
  topo.html           <head>
  casca.html          navegação, tela inicial e telas das ferramentas
  estilo.css          todo o CSS
  conteudo/*.md       as aulas, um arquivo por módulo
  paginas/*.md        escuta guiada e glossário
  referencias.json    bibliografia numerada
  js/*.js             scripts, concatenados em ordem alfabética
  sw.js               modelo do service worker
testes/
  fumaca.js           teste de fumaça em Chrome sem tela
  calibrar.js         mede e grava os volumes do sintetizador
```

## Como editar

1. Altere os arquivos em `src/`. As aulas são Markdown com alguns comandos extras, descritos no começo de `build.py`:
   - `@@modulo 1 | Título | subtítulo` e `@@aula slug | Título | minutos`
   - `:::ex Título | dose | timer=5x5/10` abre um cartão de exercício com cronômetro (5 s de som, 5 repetições, 10 s de pausa) e `:::` fecha
   - `:::pare`, `:::cuidado`, `:::lab`, `:::nota` e `:::oficio` abrem caixas
   - `{LAB}`, `{CLIN}`, `{OFICIO}` e `{OUVIDO}` põem o selo de certeza
   - `[r:1,4]` cita as referências 1 e 4 de `referencias.json`
   - `[[video:ID | título | detalhe]]` incorpora um vídeo do YouTube, carregado só no clique
2. Gere a página:
   ```
   pip install markdown
   python3 build.py
   ```
3. Confira (opcional, precisa de Node, do pacote `playwright` e de um Chrome):
   ```
   node testes/fumaca.js
   ```
4. Envie `src/`, `index.html` e `sw.js` no mesmo commit, para os dois ramos:
   ```
   git push origin main main:gh-pages
   ```

O GitHub Pages publica a raiz do ramo `gh-pages`, que é uma cópia do `main`. Para ficar com um ramo só, troque a origem para `main` em Settings → Pages e apague o `gh-pages`.

Se mexer nas fontes ou nos formatos do sintetizador (`src/js/10-sintese.js`), rode `node testes/calibrar.js` e `python3 build.py` de novo, para os volumes continuarem equilibrados.

## Créditos e licenças

- Fontes tipográficas: Pirata One, Barlow, Barlow Condensed, Source Serif 4 e JetBrains Mono, todas sob a SIL Open Font License 1.1. Os textos das licenças estão em `fontes/LICENCA-*.txt`.
- Os artigos e reportagens citados pertencem a seus autores e estão listados na página de referências do site. Nomes de bandas e de vocalistas aparecem só como referência de estudo.
- O texto das aulas e o código ainda não têm licença definida. Sem licença, valem os direitos autorais padrão do dono do repositório.
