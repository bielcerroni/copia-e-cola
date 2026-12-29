"""Options visual & functional smoke, with Chrome storage mocked (not an installed-extension test)."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1512, 'height': 1050}, color_scheme='dark')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.evaluate('''() => {
      window.chrome = {storage: {local: {
        get: async defaults => defaults,
        set: async values => {window.__savedSettings = values;}
      }}};
    }''')
    page.set_content((ROOT / 'options.html').read_text(encoding='utf-8'))
    page.add_script_tag(path=str(ROOT / 'shared.js'))
    page.add_script_tag(path=str(ROOT / 'options.js'))
    page.wait_for_function('() => document.getElementById("recentCount").value === "8"')
    page.screenshot(path='/mnt/data/copia-e-cola-settings-v0.1.3.png', full_page=True)
    assert page.get_by_role('heading', name='Preferências').count() == 1
    assert page.locator('#previewRecent').text_content() == '8 arquivos'
    page.locator('#recentCount').fill('12')
    assert page.locator('#previewRecent').text_content() == '12 arquivos'
    page.locator('#showClipboard').uncheck(force=True)
    assert page.locator('#previewClipboard').is_hidden()
    page.locator('#excludedSites').fill('exemplo.com\nintranet.empresa.com')
    page.get_by_role('button', name='Salvar alterações').click()
    page.wait_for_function('() => window.__savedSettings?.recentCount === 12')
    assert page.locator('#status').text_content() == 'Preferências salvas com sucesso.'
    assert page.evaluate('() => window.__savedSettings.excludedSites') == ['exemplo.com', 'intranet.empresa.com']
    print('PASS: prévia, preferências e salvamento funcionando')
    page.set_viewport_size({'width': 375, 'height': 800})
    page.evaluate('window.scrollTo(0,0)')
    page.screenshot(path='/mnt/data/copia-e-cola-settings-mobile-v0.1.3.png', full_page=True)
    assert page.evaluate('() => document.documentElement.scrollWidth <= window.innerWidth + 1')
    assert not errors, errors
    print('PASS: responsividade e nenhum erro JavaScript')
    browser.close()
