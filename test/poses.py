"""Optional Edge regression test. Run after generating the local preview."""

from pathlib import Path

from playwright.sync_api import sync_playwright

PAGE = Path(__file__).resolve().parents[1] / "StarryNative" / "preview.html"
SAMPLE = """() => {
    const actor = document.querySelector('#starry-dragon');
    const foot = actor.querySelector('canvas[width="460"][height="410"]');
    const ctx = foot.getContext('2d');
    const pixels = ctx.getImageData(0, 0, foot.width, foot.height).data;
    const painted = pixels.some((p, i) => i % 4 === 3 && p !== 0);
    return {painted, hidden: foot.hidden, identity: ctx.getTransform().isIdentity,
            pose: actor.dataset.pose, mode: actor.dataset.mode};
}"""


def check_transitions(page):
    def advance(ms):
        page.clock.run_for(ms)
        state = page.evaluate(SAMPLE)
        swinging = state.get("pose") == "3"
        assert state["identity"], state
        assert state["painted"] == swinging, state
        assert state["hidden"] != swinging, state
        return state

    def select(name):
        page.evaluate("""name => {
            document.dispatchEvent(new Event('pointerdown'));
            document.dispatchEvent(new CustomEvent('starry-pose', { detail: name }));
        }""", name)

    for index, target in enumerate(("thinking", "queen", "stretch", "idle", "natural")):
        portrait = {"width": 1152, "height": 2000}
        landscape = {"width": 1280, "height": 720}
        page.set_viewport_size(portrait if index % 2 == 0 else landscape)
        select("wink")
        assert advance(2300 + index * 245)["pose"] == "3"
        if target == "thinking":
            page.evaluate("work(true)")
        elif target == "idle":
            page.evaluate("document.dispatchEvent(new Event('input'))")
        elif target != "natural":
            select(target)
        for _ in range(28 if target == "natural" else 14):
            state = advance(180)
        assert state["mode"] == ("idle" if target == "natural" else target), state
        print("OK", target)
        if target == "thinking":
            page.evaluate("work(false)")
            advance(1500)


if __name__ == "__main__":
    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(reduced_motion="no-preference")
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)[:120]))
        page.clock.install(time=1700000000000)
        page.goto(PAGE.as_uri())
        assert page.evaluate("loaded") == "ready"
        page.wait_for_function("document.querySelector('#starry-dragon').dataset.mode === 'idle'")
        page.clock.pause_at(1700000010000)
        check_transitions(page)
        assert not errors, errors
        browser.close()
