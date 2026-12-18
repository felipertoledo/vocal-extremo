#!/usr/bin/env python3
"""Monta o index.html do curso a partir de src/.

Uso:      python3 build.py
Requer:   pip install markdown

Estrutura de src/:
  topo.html         <head> e abertura do <body>
  casca.html        trilho de navegação, tela inicial e telas das ferramentas
  estilo.css        todo o CSS
  conteudo/*.md     aulas (ver a sintaxe abaixo)
  referencias.json  bibliografia numerada
  js/*.js           scripts, concatenados em ordem alfabética
  paginas/*.md      páginas avulsas (escuta guiada, glossário)
  sw.js             modelo do service worker; a versão pronta é gravada na raiz

Sintaxe extra nas aulas:
  @@modulo 1 | Título | subtítulo        abre um módulo
  @@aula slug | Título | minutos         abre uma aula (id = aula-slug)
  :::ex Título | dose | timer=5x5/10     cartão de exercício (5 s, 5 repetições, 10 s de pausa)
  :::pare | :::cuidado | :::lab | :::nota | :::oficio   caixas; fecham com ':::'
  {LAB} {CLIN} {OFICIO} {OUVIDO}         selo do nível de certeza
  [r:1,4]                                citação das referências 1 e 4
  [[w:laringe]]                          ponto de montagem de um componente interativo
  [[video:ID | título | detalhe]]        vídeo do YouTube, carregado só quando a pessoa aperta para tocar
"""
import hashlib
import html
import json
import pathlib
import re
import sys

import markdown

RAIZ = pathlib.Path(__file__).resolve().parent
SRC = RAIZ / "src"

SELOS = {
    "LAB": ("lab", "LAB", "Medido em laboratório: imagem da laringe, eletroglotografia, aerodinâmica ou ressonância"),
    "CLIN": ("clin", "CLÍNICA", "Evidência clínica: revisão, diretriz ou estudo com pacientes"),
    "OFICIO": ("oficio", "OFÍCIO", "Consenso de professores e vocalistas. Funciona na prática, mas ninguém mediu"),
    "OUVIDO": ("ouvido", "OUVIDO", "Leitura de ouvido de como alguém soa. Pode estar errada"),
}
CAIXAS = {"pare": "Pare", "cuidado": "Cuidado", "lab": "O que foi medido", "nota": "Nota", "oficio": "Do ofício"}

esc = html.escape


def ler_refs():
    refs = json.loads((SRC / "referencias.json").read_text("utf-8"))
    por_n = {r["n"]: r for r in refs}
    if len(por_n) != len(refs):
        sys.exit("referencias.json: número repetido")
    return refs, por_n


def pre(md, por_n, onde):
    """Converte a sintaxe extra em HTML antes do Markdown."""
    saida, pilha = [], []
    for ln in md.split("\n"):
        m = re.match(r"^:::(\w+)\s*(.*)$", ln)
        if m:
            tipo, resto = m.group(1), m.group(2).strip()
            args = [a.strip() for a in resto.split("|")] if resto else []
            if tipo == "ex":
                titulo = args[0] if args else "Exercício"
                dose = args[1] if len(args) > 1 else ""
                botao = ""
                for a in args[2:]:
                    t = re.match(r"timer=(\d+)x(\d+)(?:/(\d+))?$", a)
                    if not t:
                        sys.exit(f"{onde}: argumento de exercício inválido: {a}")
                    botao = (
                        f'<button class="mini-timer" type="button" data-dur="{t.group(1)}" '
                        f'data-reps="{t.group(2)}" data-rest="{t.group(3) or 0}">Cronômetro</button>'
                    )
                saida += [
                    "",
                    '<article class="ex" markdown="1">',
                    f'<header class="ex-h"><h4>{esc(titulo)}</h4><span class="dose">{esc(dose)}</span>{botao}</header>',
                    "",
                ]
                pilha.append("article")
            elif tipo in CAIXAS:
                titulo = args[0] if args else CAIXAS[tipo]
                saida += ["", f'<aside class="caixa caixa-{tipo}" markdown="1">', f'<p class="caixa-t">{esc(titulo)}</p>', ""]
                pilha.append("aside")
            else:
                sys.exit(f"{onde}: bloco desconhecido ':::{tipo}'")
            continue
        if ln.strip() == ":::":
            if not pilha:
                sys.exit(f"{onde}: ':::' sem bloco aberto")
            saida += ["", f"</{pilha.pop()}>", ""]
            continue
        saida.append(ln)
    if pilha:
        sys.exit(f"{onde}: bloco não fechado")
    txt = "\n".join(saida)

    def selo(m):
        cls, rotulo, dica = SELOS[m.group(1)]
        return f'<span class="ev ev-{cls}" title="{esc(dica)}">{rotulo}</span>'

    txt = re.sub(r"\{(LAB|CLIN|OFICIO|OUVIDO)\}", selo, txt)

    def cita(m):
        partes = []
        for s in m.group(1).split(","):
            n = int(s.strip())
            if n not in por_n:
                sys.exit(f"{onde}: referência {n} não existe")
            partes.append(f'<a href="#referencias" data-ref="{n}" title="{esc(por_n[n]["curto"])}">{n}</a>')
        return '<sup class="cit">' + ", ".join(partes) + "</sup>"

    txt = re.sub(r"\[r:([\d, ]+)\]", cita, txt)
    txt = re.sub(
        r"\[\[w:([\w-]+)(?:\|([^\]]*))?\]\]",
        lambda m: f'<div class="w" data-w="{m.group(1)}" data-arg="{esc(m.group(2) or "")}"></div>',
        txt,
    )

    def video(m):
        partes = [p.strip() for p in m.group(1).split("|")]
        if len(partes) != 3 or not re.fullmatch(r"[\w-]{11}", partes[0]):
            sys.exit(f"{onde}: vídeo inválido: {m.group(0)}")
        ident, titulo, detalhe = partes
        return (
            f'<figure class="video" data-yt="{ident}" data-titulo="{esc(titulo)}">'
            f'<button class="video-capa" type="button"><span class="video-play" aria-hidden="true"></span>'
            f'<span class="video-t">{esc(titulo)}</span><span class="video-s">{esc(detalhe)}</span>'
            f'<span class="video-a">Tocar aqui</span></button>'
            f'<figcaption>O vídeo só é carregado do YouTube quando você aperta para tocar. A partir daí o YouTube recebe os dados de acesso de sempre. '
            f'<a href="https://www.youtube.com/watch?v={ident}">Abrir no YouTube</a></figcaption></figure>'
        )

    txt = re.sub(r"\[\[video:([^\]]+)\]\]", video, txt)
    return txt


def md_html(md, por_n, onde):
    out = markdown.markdown(pre(md, por_n, onde), extensions=["tables", "attr_list", "md_in_html", "sane_lists"])
    out = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', out)
    out = out.replace("<table>", '<div class="tabela"><table>').replace("</table>", "</table></div>")
    return out


def ler_modulos():
    modulos, mod, aula = [], None, None
    for arq in sorted((SRC / "conteudo").glob("*.md")):
        for ln in arq.read_text("utf-8").split("\n"):
            if ln.startswith("@@modulo"):
                n, titulo, sub = [p.strip() for p in ln[len("@@modulo"):].split("|")]
                mod = {"n": n, "titulo": titulo, "sub": sub, "aulas": []}
                modulos.append(mod)
                aula = None
            elif ln.startswith("@@aula"):
                slug, titulo, minutos = [p.strip() for p in ln[len("@@aula"):].split("|")]
                aula = {"id": "aula-" + slug, "titulo": titulo, "min": int(minutos), "md": [], "mod": mod["n"]}
                mod["aulas"].append(aula)
            elif aula is not None:
                aula["md"].append(ln)
    return modulos


def montar():
    refs, por_n = ler_refs()
    modulos = ler_modulos()
    aulas = [a for m in modulos for a in m["aulas"]]
    ids = [a["id"] for a in aulas]
    if len(set(ids)) != len(ids):
        sys.exit("aula com id repetido")

    # trilho de navegação
    nav = []
    for m in modulos:
        nav.append(f'<details class="nav-mod" data-mod="{m["n"]}"><summary><span class="nav-n">{m["n"]}</span>{esc(m["titulo"])}</summary><ol>')
        for a in m["aulas"]:
            nav.append(f'<li><a href="#{a["id"]}"><span class="tic" aria-hidden="true"></span>{esc(a["titulo"])}</a></li>')
        nav.append("</ol></details>")

    # grade de módulos da tela inicial
    grade = []
    for m in modulos:
        mins = sum(a["min"] for a in m["aulas"])
        grade.append(
            f'<a class="mod-card" href="#{m["aulas"][0]["id"]}" data-mod="{m["n"]}"><span class="mod-n">{m["n"]}</span>'
            f'<span class="mod-t">{esc(m["titulo"])}</span><span class="mod-s">{esc(m["sub"])}</span>'
            f'<span class="mod-m"><span data-feitas></span>{len(m["aulas"])} aulas · {mins} min</span></a>'
        )

    # aulas
    secoes, palavras = [], 0
    for i, a in enumerate(aulas):
        mod = next(m for m in modulos if m["n"] == a["mod"])
        k = mod["aulas"].index(a) + 1
        corpo = md_html("\n".join(a["md"]), por_n, a["id"])
        palavras += len(re.sub(r"<[^>]+>", " ", corpo).split())
        ant = f'<a class="ant" href="#{aulas[i-1]["id"]}"><span>Anterior</span>{esc(aulas[i-1]["titulo"])}</a>' if i else "<span></span>"
        prox = (
            f'<a class="prox" href="#{aulas[i+1]["id"]}"><span>Próxima</span>{esc(aulas[i+1]["titulo"])}</a>'
            if i + 1 < len(aulas)
            else '<a class="prox" href="#treino"><span>Agora</span>Ir para o treino guiado</a>'
        )
        secoes.append(
            f'<section class="view aula" id="{a["id"]}" data-mod="{a["mod"]}">'
            f'<header class="aula-h"><p class="olho">Módulo {mod["n"]} · {esc(mod["titulo"])} · aula {k} de {len(mod["aulas"])}</p>'
            f'<h1>{esc(a["titulo"])}</h1>'
            f'<div class="aula-meta"><span>{a["min"]} min de leitura</span>'
            f'<button class="btn btn-fino" type="button" data-narrar hidden>Ouvir a aula</button>'
            f'<label class="feito"><input type="checkbox" data-feita="{a["id"]}"> Concluída</label></div></header>'
            f'<div class="prosa">{corpo}</div>'
            f'<footer class="aula-nav">{ant}{prox}</footer></section>'
        )

    # referências
    grupos = [
        ("artigos", "Artigos científicos", "Localizados no PubMed. O DOI leva ao texto original."),
        ("clinica", "Fontes clínicas e de divulgação científica", ""),
        ("vocalistas", "Entrevistas e reportagens sobre os vocalistas", ""),
    ]
    rf = []
    for chave, titulo, sub in grupos:
        itens = [r for r in refs if r["grupo"] == chave]
        if not itens:
            continue
        rf.append(f"<h2>{titulo}</h2>" + (f'<p class="fraco">{sub}</p>' if sub else "") + '<ol class="refs">')
        for r in itens:
            link = ""
            if r.get("doi"):
                link = f' <a href="https://doi.org/{esc(r["doi"])}" target="_blank" rel="noopener">doi:{esc(r["doi"])}</a>'
            elif r.get("url"):
                link = f' <a href="{esc(r["url"])}" target="_blank" rel="noopener">abrir a fonte</a>'
            nota = f'<span class="ref-nota">{esc(r["nota"])}</span>' if r.get("nota") else ""
            rf.append(f'<li id="ref-{r["n"]}" value="{r["n"]}">{esc(r["texto"])}{link}{nota}</li>')
        rf.append("</ol>")

    dados = [{"id": a["id"], "t": a["titulo"], "mod": a["mod"], "min": a["min"]} for a in aulas]

    css = (SRC / "estilo.css").read_text("utf-8")
    js = []
    for arq in sorted((SRC / "js").glob("*.js")):
        codigo = arq.read_text("utf-8")
        if "</script" in codigo:
            sys.exit(f"{arq.name}: contém </script")
        js.append(f"<script>\n/* {arq.name} */\n{codigo}\n</script>")

    pagina = (SRC / "topo.html").read_text("utf-8").replace("/*CSS*/", css)
    casca = (SRC / "casca.html").read_text("utf-8")
    # páginas avulsas em Markdown: src/paginas/nome.md entra em <!--PAG:nome-->
    for arq in sorted((SRC / "paginas").glob("*.md")):
        marca = f"<!--PAG:{arq.stem}-->"
        if marca not in casca:
            sys.exit(f"casca.html: falta a marca {marca}")
        casca = casca.replace(marca, md_html(arq.read_text("utf-8"), por_n, arq.name))
    for marca, valor in {
        "<!--NAV-->": "\n".join(nav),
        "<!--MODULOS-->": "\n".join(grade),
        "<!--AULAS-->": "\n".join(secoes),
        "<!--REFS-->": "\n".join(rf),
        "<!--N_AULAS-->": str(len(aulas)),
    }.items():
        if marca not in casca:
            sys.exit(f"casca.html: falta a marca {marca}")
        casca = casca.replace(marca, valor)
    pagina += casca
    pagina += "<script>window.VX_AULAS=" + json.dumps(dados, ensure_ascii=False).replace("<", "\\u003c") + ";</script>\n"
    pagina += "\n".join(js) + "\n</body>\n</html>\n"
    (RAIZ / "index.html").write_text(pagina, "utf-8")

    # service worker: lista de arquivos para uso offline e versão que muda quando o conteúdo muda
    arquivos = ["./", "index.html", "manifest.webmanifest"]
    for pasta, padrao in (("icons", "*"), ("fontes", "*.woff2")):
        arquivos += sorted(f"{pasta}/{f.name}" for f in (RAIZ / pasta).glob(padrao) if f.is_file())
    marca = hashlib.sha256(pagina.encode() + "".join(arquivos).encode()).hexdigest()[:10]
    sw = (SRC / "sw.js").read_text("utf-8")
    for chave in ("/*VERSAO*/", "/*ARQUIVOS*/"):
        if chave not in sw:
            sys.exit(f"src/sw.js: falta a marca {chave}")
    sw = sw.replace("/*VERSAO*/", marca).replace("/*ARQUIVOS*/", json.dumps(arquivos, ensure_ascii=False))
    (RAIZ / "sw.js").write_text(sw, "utf-8")
    print(f"index.html: {len(pagina.encode())/1024:.0f} KB · {len(modulos)} módulos · {len(aulas)} aulas · ~{palavras} palavras · {len(refs)} referências")


if __name__ == "__main__":
    montar()
