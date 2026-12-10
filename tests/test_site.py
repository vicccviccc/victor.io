"""Testes de interação e responsividade, sem abrir o Spotify."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import subprocess
import sys
import time
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:8765/"
server = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            with urlopen(URL, timeout=1):
                break
        except OSError:
            time.sleep(.1)
    else:
        raise RuntimeError("Servidor indisponível")
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for width in (360, 390, 768, 1024, 1440):
            page = browser.new_page(viewport={"width":width, "height":850}, reduced_motion="reduce")
            # Simula falha das capas externas para testar a alternativa local.
            page.route("https://**/*", lambda route: route.abort())
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(URL)
            expect(page.locator(".faixa:visible")).to_have_count(5)
            expect(page.locator(".encarte")).to_have_count(5)
            expect(page.locator(".girar-disco")).to_be_disabled()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator("#busca").fill("novulent")
            expect(page.locator(".faixa:visible")).to_have_count(1)
            expect(page.locator(".faixa:visible .faixa-titulo")).to_have_text("unknown feelings")
            page.locator("#busca").fill("sem resultado")
            expect(page.locator(".sem-faixas")).to_be_visible()
            page.locator("#limpar").click()
            page.locator("#genero").select_option("Indie Pop")
            expect(page.locator(".faixa:visible")).to_have_count(1)
            page.locator("#genero").select_option("")
            page.locator("#ordem").select_option("antiga")
            expect(page.locator(".faixa").first).to_have_attribute("data-track","eyes-without-a-face")
            page.locator('[data-track="pain"] .favoritar').click()
            expect(page.locator('[data-track="pain"] .favoritar')).to_have_attribute("aria-pressed","true")
            page.locator("#so-favoritos").check()
            expect(page.locator(".faixa:visible")).to_have_count(1)
            page.reload()
            expect(page.locator('[data-track="pain"] .favoritar')).to_have_attribute("aria-pressed","true")
            page.locator(".proxima-faixa").click()
            expect(page.locator(".disco-faixa")).to_contain_text("Pain")
            expect(page.locator(".faixa-selecionada")).to_have_attribute("data-track","pain")
            page.locator(".encarte").first.scroll_into_view_if_needed()
            expect(page.locator(".capa-encarte img").first).to_have_attribute("src","assets/disco.svg")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors, errors
            print(f"{width}px: catálogo, filtros, favoritos, capas e responsividade OK",flush=True)
            page.close()
        page = browser.new_page(viewport={"width":390,"height":850}, reduced_motion="no-preference")
        page.route("https://**/*", lambda route: route.abort())
        page.goto(URL)
        page.locator(".girar-disco").click()
        expect(page.locator(".disco")).to_have_css("animation-play-state","running")
        page.locator(".movimento").click()
        expect(page.locator(".girar-disco")).to_be_disabled()
        expect(page.locator(".movimento")).to_have_attribute("aria-pressed","true")
        page.reload()
        expect(page.locator(".movimento")).to_have_attribute("aria-pressed","true")
        page.locator(".movimento").click()
        expect(page.locator(".girar-disco")).to_be_enabled()
        page.close()
        page = browser.new_page(java_script_enabled=False, viewport={"width":360,"height":850})
        page.route("https://**/*", lambda route: route.abort())
        page.goto(URL)
        expect(page.locator(".faixa:visible")).to_have_count(5)
        expect(page.locator(".encarte")).to_have_count(5)
        expect(page.locator(".filtros")).not_to_be_visible()
        page.close()
        browser.close()
finally:
    server.terminate()
    server.wait()
