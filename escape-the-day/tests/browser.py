"""Optional browser regression. Run python tests/browser.py with Playwright installed.

CHROMIUM can point to a local Chrome/Chromium executable. Without it we try
system Chromium, then Playwright's bundled browser. Nothing touches real saves.
"""
import json
import os
import shutil
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import Error as BrowserError, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ROUTES = json.loads((ROOT / "tests" / "solutions.json").read_text(encoding="utf-8"))
PREFIX = "/escape-the-day/"
DIALOG = "#dialog[open] .panel-body"


class FileProtocolBlocked(Exception):
    """Managed browsers may explicitly deny local file navigation."""


class GameFiles(SimpleHTTPRequestHandler):
    """Serve only the game folder, under the same subpath as GitHub Pages."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404)
            return
        self.path = "/" + self.path[len(PREFIX):]
        super().do_GET()

    def log_message(self, *args):
        pass


@contextmanager
def local_game():
    with ThreadingHTTPServer(("127.0.0.1", 0), GameFiles) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{PREFIX}"
        finally:
            server.shutdown()
            thread.join()


@contextmanager
def session(browser, url, width=1366, height=768, **options):
    context = browser.new_context(viewport={"width": width, "height": height}, **options)
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("requestfailed", lambda request: errors.append(f"{request.failure} {request.url}"))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    try:
        page.goto(url)
        page.evaluate("document.fonts.ready")
        expect(control(page, "newGame")).to_be_visible()
        check_width(page)
        yield page
        assert not errors, errors
    except Exception as error:
        if (url.startswith("file:") and isinstance(error, BrowserError)
                and "net::ERR_BLOCKED_BY_ADMINISTRATOR" in str(error)):
            raise FileProtocolBlocked from error
        print(f"Failed at {page.url} ({page.viewport_size})", flush=True)
        print(page.locator("body").inner_text()[:1400], flush=True)
        for error in errors:
            print(error, flush=True)
        raise
    finally:
        context.close()


def control(page, action, extra=""):
    return page.locator(f'#app [data-act="{action}"]{extra}')


def modal(page, action, extra=""):
    # Many dialogs have the same action on both the close icon and a button.
    return page.locator(f'{DIALOG} [data-act="{action}"]{extra}')


def cell(page, z):
    return page.locator(f'.cell[data-z="{z}"]')


def saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('escape-the-day.v1'))")


def check_width(page):
    dimensions = page.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    assert dimensions[0] <= dimensions[1] + 1, dimensions


def ready(page, turn):
    # Wait for input to unlock, never guess how long an animation will take.
    page.wait_for_function("""n => document.body.dataset.phase === 'PLAYER_TURN'
      && !document.querySelector('#dialog').open
      && document.querySelector('#turn').textContent === String(n)""", arg=turn)


def start(page):
    expect(page.locator("#dialog .item-guide")).to_have_count(3)
    modal(page, "start").click()


def style(page, field, value):
    return modal(page, "style", f'[data-field="{field}"][data-value="{value}"]')


def new_student(page):
    expect(page).to_have_title("Run HKU Run")
    expect(page.locator(".logo")).to_have_attribute("aria-label", "Run HKU Run")
    expect(control(page, "newGame")).to_have_text("New Game")
    expect(control(page, "resume")).to_be_disabled()
    control(page, "select").click()
    expect(modal(page, "level", ":disabled")).to_have_count(len(ROUTES) - 1)
    page.locator("#dialog header button").click()

    control(page, "language").click()
    expect(control(page, "newGame")).to_have_text("开始游戏")
    expect(page).to_have_title("奔跑吧！HKUer")
    expect(page.locator(".logo")).to_have_attribute("aria-label", "奔跑吧！HKUer")
    page.reload()
    expect(page.locator("html")).to_have_attribute("lang", "zh-Hans")
    control(page, "settings").click()
    modal(page, "language").click()
    modal(page, "toggle", '[data-key="music"]').click()
    page.locator("#dialog .primary").click()
    expect(control(page, "newGame")).to_have_text("New Game")
    assert not saved(page)["music"]

    control(page, "newGame").click()
    name = page.locator("#nickname")
    name.press_sequentially("Ada R")
    expect(name).to_have_value("Ada R")
    avatar = page.locator("#avatar")
    boy = avatar.inner_html()
    expect(style(page, "body", 1)).to_have_attribute("aria-pressed", "true")
    expect(style(page, "bottom", 1)).to_be_hidden()
    style(page, "body", 2).click()
    girl = avatar.inner_html()
    assert boy != girl
    expect(style(page, "hair", 1)).to_have_attribute("aria-pressed", "true")
    expect(style(page, "bottom", 0)).to_have_attribute("aria-pressed", "true")
    style(page, "bottom", 1).click()
    assert avatar.inner_html() != girl
    modal(page, "restoreLook").click()
    assert avatar.inner_html() == girl
    look = {"body": 2}
    for field, count in [("hair", 6), ("dye", 6), ("expression", 6), ("bottom", 2), ("shirt", 7), ("bag", 5)]:
        choices = modal(page, "style", f'[data-field="{field}"]')
        assert choices.count() >= count
        before = avatar.inner_html()
        choices.last.click()
        expect(choices.last).to_have_attribute("aria-pressed", "true")
        assert avatar.inner_html() != before
        value = choices.last.get_attribute("data-value")
        look[field] = value if value.startswith("#") else int(value)
    preview = avatar.inner_html()
    style(page, "body", 0).click()
    expect(style(page, "bottom", 1)).to_be_hidden()
    style(page, "body", 1).click()
    assert avatar.inner_html() == boy
    style(page, "body", 2).click()
    assert avatar.inner_html() == preview
    modal(page, "begin").click()
    assert page.locator(".cell .hero").inner_html() == preview
    assert page.locator(".student-card .art").inner_html() == preview
    assert saved(page)["name"] == "Ada R" and saved(page)["look"] == look
    page.reload()
    control(page, "resume").click()
    assert page.locator(".cell .hero").inner_html() == preview
    print("PASS two presets, neutral style, skirt, reset, customization and reloaded map", flush=True)
    start(page)
    for i in range(6):
        expect(page.locator(".lesson-slide b")).to_have_text(f"{i+1} / 6")
        page.keyboard.press("ArrowUp")
        expect(page.locator("#turn")).to_have_text("0")
        modal(page, "next").click()
    ready(page, 0)


def check_turns(page):
    old = saved(page)
    control(page, "pause").click()
    modal(page, "editStudent").click()
    style(page, "bottom", 0).click()
    modal(page, "pause").click()
    assert saved(page) == old
    modal(page, "dismiss").click()
    ready(page, 0)
    cell(page, 25).click()
    expect(page.locator("#toast")).to_contain_text("Stone")
    ready(page, 0)
    # Level one starts on the bottom row, with breakfast one tile above.
    page.keyboard.press("ArrowDown")
    ready(page, 0)
    page.keyboard.down("ArrowUp")
    page.keyboard.down("ArrowUp")  # A real keyboard repeat.
    page.keyboard.press("Space")   # Also press a different key during animation.
    page.keyboard.up("ArrowUp")
    ready(page, 1)
    control(page, "pause").click()
    modal(page, "editStudent").click()
    style(page, "expression", 2).click()
    changed = page.locator("#avatar").inner_html()
    modal(page, "begin").click()
    ready(page, 1)
    assert saved(page)["look"] == {**old["look"], "expression": 2}
    assert page.locator(".cell .hero").inner_html() == changed
    assert page.locator(".student-card .art").inner_html() == changed
    expect(page.locator(".cell.hazard")).to_have_count(3)
    expect(control(page, "slot", ":enabled")).to_have_count(1)
    page.keyboard.press("1")
    control(page, "mode", '[data-mode="lure"]').click()
    cell(page, 0).click()  # Out-of-range target.
    expect(page.locator("#turn")).to_have_text("1")
    page.keyboard.press("Escape")
    ready(page, 1)
    page.keyboard.press("Escape")
    modal(page, "settings").click()
    modal(page, "language").click()
    expect(page.locator("#warning")).to_contain_text("野猪")
    modal(page, "language").click()
    expect(page.locator("#warning")).to_contain_text("Charge")
    page.locator("#dialog .primary").click()
    modal(page, "help").click()
    modal(page, "tutorial").click()
    modal(page, "skip").click()
    page.locator("#dialog .primary").click()  # Help → pause.
    page.keyboard.press("w")
    expect(page.locator("#turn")).to_have_text("1")
    modal(page, "dismiss").click()
    ready(page, 1)

    page.keyboard.press("r")
    modal(page, "dismiss").click()
    ready(page, 1)
    page.keyboard.press("r")
    modal(page, "retry").click()
    ready(page, 0)
    # Do nothing until the boar catches us. Retry is immediate and free.
    for turn in range(1, 32):
        page.keyboard.press("Space")
        page.wait_for_function("""t => document.body.dataset.phase === 'GAME_OVER' ||
          (document.body.dataset.phase === 'PLAYER_TURN' &&
           document.querySelector('#turn').textContent === String(t))""", arg=turn)
        if page.locator("#dialog").is_visible():
            break
    expect(page.locator("#dialog-title")).to_have_text("Caught!")
    modal(page, "retry").click()
    ready(page, 0)
    assert saved(page)["unlocked"] == 1
    print("PASS menu, language, avatar, tutorial, input lock, pause, restart and capture", flush=True)


def action(page, command):
    kind = command["t"]
    if kind == "move":
        page.keyboard.press(["ArrowUp", "d", "ArrowDown", "a"][command["d"]])
    elif kind == "wait":
        page.keyboard.press("Space")
    elif kind in ("item", "interact"):
        if kind == "item":
            page.keyboard.press(str(command["slot"] + 1))
            control(page, "mode", f'[data-mode="{command["mode"]}"]').click()
        else:
            control(page, "interact").click()
        cell(page, command["z"]).click()
    else:
        raise ValueError(command)


def campaign(page):
    # Reproduce every supplied solution through controls, never by injecting state.
    for k, route in enumerate(ROUTES):
        if k:
            modal(page, "continue").click()
            start(page)
        check_width(page)
        ready(page, 0)
        expect(page.locator(".cell")).to_have_count((8 + 2 * k) ** 2)
        if k >= 2:
            art = page.locator(f".cell .foe .pursuer-{k}")
            expect(art).to_be_visible()
            assert "pursuers.svg" in art.evaluate("el => getComputedStyle(el).backgroundImage")
            assert art.evaluate("el => getComputedStyle(el).backgroundPositionX") == f"{(k-2)*50}%"
        if k == 3:  # A removable stand is directly above this starting point.
            action(page, {"t": "interact", "z": 156})
            ready(page, 1)
            expect(cell(page, 156)).to_have_attribute("title", "Open path")
            page.keyboard.press("r")
            modal(page, "retry").click()
            ready(page, 0)
            expect(cell(page, 156)).to_have_attribute("title", "Display stand · Durability 1")
        for turn, command in enumerate(route, start=1):
            try:
                action(page, command)
                if turn < len(route):
                    ready(page, turn)
                else:
                    expect(page.locator("#dialog-title")).to_have_text("Level Complete")
            except Exception:
                print(f"Level {k+1}, turn {turn}, {command}", flush=True)
                raise
        record = saved(page)
        assert record["best"][k]["turn"] == len(route)
        assert record["best"][k]["stars"] == 3
        assert record["unlocked"] == min(k + 2, len(ROUTES))
        print(f"PASS Level {k+1}, {len(route)} turns, 3 stars", flush=True)

    modal(page, "summary").click()
    expect(page.locator("#dialog-title")).to_have_text("You Survived Another Day at HKU!")
    expect(page.locator(".score-row")).to_have_count(len(ROUTES))
    expect(page.locator("#dialog .record")).to_contain_text(str(sum(map(len, ROUTES))))
    modal(page, "menu").click()
    page.reload()
    expect(control(page, "resume")).to_be_enabled()
    control(page, "select").click()
    expect(modal(page, "level", ":enabled")).to_have_count(len(ROUTES))
    expect(page.locator(".route .stars")).to_have_count(len(ROUTES))
    return page.context.storage_state()


def phone(page):
    control(page, "resume").tap()
    modal(page, "start").tap()
    ready(page, 0)
    expect(page.locator(".cell")).to_have_count(256)
    check_width(page)
    buttons = control(page, "move")
    expect(buttons).to_have_count(4)
    for button in buttons.all():
        expect(button).to_be_in_viewport(ratio=0.95)
    control(page, "zoom").tap()
    expect(page.locator(".board.zoomed .cell.here")).to_be_in_viewport()
    control(page, "zoom").tap()
    control(page, "details").tap()
    expect(page.locator(".sidebar.expanded")).to_be_visible()
    control(page, "details").tap()
    direction = ROUTES[-1][0]["d"]
    control(page, "move", f'[data-d="{direction}"]').tap()
    ready(page, 1)
    slot = control(page, "slot", '[data-slot="0"]')
    slot.tap()
    control(page, "cancel").tap()
    ready(page, 1)
    slot.tap()
    control(page, "mode", '[data-mode="hide"]').tap()
    control(page, "use").tap()
    ready(page, 2)
    expect(slot).to_be_disabled()
    control(page, "pause").tap()
    modal(page, "select").tap()
    modal(page, "level", '[data-k="0"]').tap()
    modal(page, "start").tap()
    ready(page, 0)
    cell(page, 49).tap()
    ready(page, 1)
    control(page, "pause").tap()
    modal(page, "menu").tap()
    control(page, "settings").tap()
    modal(page, "reset").tap()
    modal(page, "settings").tap()  # Cancel must preserve the five best scores.
    assert len(saved(page)["best"]) == len(ROUTES)
    modal(page, "reset").tap()
    modal(page, "erase").tap()
    page.reload()
    expect(control(page, "resume")).to_be_disabled()
    assert saved(page)["unlocked"] == 1
    print("PASS 390×844 touch, Continue, level select and reset confirmation", flush=True)


def tablet(browser, url):
    with session(browser, url, 768, 1024, has_touch=True) as page:
        control(page, "newGame").tap()
        modal(page, "begin").tap()
        modal(page, "start").tap()
        modal(page, "skip").tap()
        cell(page, 49).tap()
        ready(page, 1)
        check_width(page)
        print(f"PASS 768×1024 tablet launch and touch movement on {url}", flush=True)


def touch_campaign(browser, url):
    """Replay the same routes in Chinese with touch alone, including targeted items."""
    with session(browser, url, 375, 667, is_mobile=True, has_touch=True) as page:
        control(page, "language").tap()
        control(page, "settings").tap()
        modal(page, "toggle", '[data-key="reduced"]').tap()
        page.locator("#dialog .primary").tap()
        control(page, "newGame").tap()
        for field, value in [("body", 2), ("hair", 3), ("dye", "#8a5eb0"), ("expression", 1), ("bottom", 1)]:
            style(page, field, value).tap()
        avatar = page.locator("#avatar").inner_html()
        for width, height in [(320, 568), (390, 844), (375, 667)]:
            page.set_viewport_size({"width": width, "height": height})
            expect(modal(page, "begin")).to_be_in_viewport(ratio=0.99)
            expect(page.locator("#avatar")).to_be_in_viewport(ratio=0.99)
            assert page.locator("#dialog").evaluate("el => el.scrollWidth <= el.clientWidth")
        modal(page, "begin").tap()
        for k, route in enumerate(ROUTES):
            if k:
                modal(page, "continue").tap()
            assert page.locator(".cell .hero").inner_html() == avatar
            modal(page, "start").tap()
            if k == 0:
                modal(page, "skip").tap()
            for turn, command in enumerate(route):
                ready(page, turn)
                if command["t"] == "move":
                    control(page, "move", f'[data-d="{command["d"]}"]').tap()
                elif command["t"] == "wait":
                    control(page, "wait").tap()
                else:
                    if command["t"] == "item":
                        control(page, "slot", f'[data-slot="{command["slot"]}"]').tap()
                        control(page, "mode", f'[data-mode="{command["mode"]}"]').tap()
                    else:
                        assert command["t"] == "interact"
                        control(page, "interact").tap()
                    cell(page, command["z"]).tap()
            expect(page.locator("#dialog-title")).to_have_text("逃脱成功")
            assert page.locator("#dialog .ending .art").inner_html() == avatar
            record = saved(page)["best"][k]
            assert record["turn"] == len(route) and record["stars"] == 3
            print(f"PASS Chinese touch level {k+1}, {len(route)} turns, 3 stars", flush=True)
        modal(page, "summary").tap()
        expect(page.locator("#dialog .record")).to_contain_text(str(sum(map(len, ROUTES))))
        modal(page, "menu").tap()
        control(page, "resume").tap()
        modal(page, "start").tap()
        ready(page, 0)
        # On the largest map all the movement buttons must remain in view.
        sizes = [(320, 568), (375, 667), (390, 844), (412, 915), (568, 320),
                 (844, 390), (768, 1024), (1024, 600), (1024, 768), (1366, 768), (1440, 900)]
        for width, height in sizes:
            page.set_viewport_size({"width": width, "height": height})
            check_width(page)
            for button in control(page, "move").all():
                expect(button).to_be_in_viewport(ratio=0.99)
        print(f"PASS movement controls at {len(sizes)} viewport sizes", flush=True)


def main():
    binary = os.environ.get("CHROMIUM") or shutil.which("chromium")
    with sync_playwright() as playwright, local_game() as url:
        browser = playwright.chromium.launch(headless=True, executable_path=binary)
        try:
            print(f"Chromium {browser.version} | {url}", flush=True)
            with session(browser, url) as page:
                new_student(page)
                check_turns(page)
                state = campaign(page)
            with session(browser, url, 390, 844, has_touch=True, is_mobile=True, storage_state=state) as page:
                phone(page)
            tablet(browser, url)
            touch_campaign(browser, url)
            try:
                tablet(browser, (ROOT / "index.html").as_uri())
            except FileProtocolBlocked:
                print("SKIP file:// navigation denied by browser administrator")
        finally:
            browser.close()
    print("PASS no page errors or failed resources")


if __name__ == "__main__":
    main()
