"""Static contract tests for the shipped V2 HTML, CSS, JS and menu data."""
from collections import Counter
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class DocumentParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.assets = []
        self.inline_handlers = []
        self.inline_styles = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids.append(values["id"])
        if any(name.lower().startswith("on") for name, _ in attrs):
            self.inline_handlers.append(tag)
        if "style" in values:
            self.inline_styles.append(tag)
        if tag == "script" and values.get("src"):
            asset = values["src"]
            if not asset.startswith(("http://", "https://", "//")):
                self.assets.append(asset)
        if tag == "link" and values.get("rel") == "stylesheet":
            asset = values.get("href", "")
            if not asset.startswith(("http://", "https://", "//")):
                self.assets.append(asset)


class SiteContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index = (ROOT / "index.html").read_text(encoding="utf-8-sig")
        cls.app_html = (ROOT / "app.html").read_text(encoding="utf-8-sig")
        cls.js = (ROOT / "app.js").read_text(encoding="utf-8")
        cls.css = (ROOT / "styles.css").read_text(encoding="utf-8")
        cls.sw = (ROOT / "sw.js").read_text(encoding="utf-8")
        cls.data = json.loads((ROOT / "data" / "menu.json").read_text(encoding="utf-8"))
        cls.parser = DocumentParser()
        cls.parser.feed(cls.index)

    def test_pages_entry_and_documented_app_are_identical(self):
        self.assertEqual(self.index, self.app_html)

    def test_html_is_swedish_semantic_and_has_unique_ids(self):
        self.assertIn('<html lang="sv">', self.index)
        self.assertIn('<main id="main" class="page-shell" tabindex="-1">', self.index)
        self.assertEqual(
            [key for key, count in Counter(self.parser.ids).items() if count > 1],
            [],
        )

    def test_all_local_html_assets_exist(self):
        self.assertEqual([asset.split("?", 1)[0] for asset in self.parser.assets], ["styles.css", "app.js"])
        for asset in self.parser.assets:
            local_path = asset.split("?", 1)[0]
            self.assertTrue((ROOT / local_path).is_file(), f"Missing local asset: {local_path}")

    def test_no_inline_handlers_or_inline_styles(self):
        self.assertEqual(self.parser.inline_handlers, [])
        self.assertEqual(self.parser.inline_styles, [])

    def test_javascript_dom_ids_exist_in_html(self):
        selectors = set(re.findall(r'\$\(["\']([a-z][a-z0-9-]*)["\']\)', self.js))
        self.assertTrue(selectors)
        self.assertEqual(selectors - set(self.parser.ids), set())

    def test_desktop_menu_refreshes_from_live_site_with_bundled_fallback(self):
        self.assertIn('window.location.hostname === "tauri.localhost"', self.js)
        self.assertIn('https://kallekalsong.github.io/Nynasskolan-Matsedel-V2/data/menu.json', self.js)
        self.assertIn('const MENU_FALLBACK_URL = "./data/menu.json";', self.js)
        self.assertIn('const menuSources = IS_TAURI ? [MENU_URL, MENU_FALLBACK_URL] : [MENU_URL];', self.js)
        self.assertNotIn("localhost:3001", self.js)
        self.assertNotIn("/data/data.json", self.js)

    def test_css_braces_and_variables_are_balanced(self):
        self.assertEqual(self.css.count("{"), self.css.count("}"))
        declared = set(re.findall(r'(--[\w-]+)\s*:', self.css))
        used = set(re.findall(r'var\((--[\w-]+)', self.css))
        self.assertEqual(used - declared, set())

    def test_css_has_mobile_print_and_reduced_motion_rules(self):
        self.assertIn("@media (max-width: 680px)", self.css)
        self.assertIn("@media print", self.css)
        self.assertIn("prefers-reduced-motion", self.css)

    def test_menu_data_is_valid_for_nynasskolan(self):
        self.assertEqual(self.data.get("status"), "ok")
        self.assertEqual(self.data.get("school"), "Nynässkolan")
        self.assertGreaterEqual(len(self.data.get("weeks", [])), 1)
        for week in self.data["weeks"]:
            self.assertGreaterEqual(int(week["week"]), 1)
            self.assertLessEqual(int(week["week"]), 53)
            self.assertTrue(week["days"])
            for day in week["days"]:
                parsed = date.fromisoformat(day["date"])
                iso = parsed.isocalendar()
                self.assertEqual((iso.year, iso.week), (int(week["year"]), int(week["week"])))
                self.assertIsInstance(day.get("meals"), list)

    def test_theme_gallery_has_thirteen_complete_palettes(self):
        themes = {
            "forest", "ocean", "lavender", "sunset", "rose", "midnight",
            "vanilla", "matcha", "cherry", "graphite", "sky", "retro", "aurora",
        }
        for theme in themes:
            self.assertIn(f'data-theme="{theme}"', self.css)
            self.assertIn(f'data-theme-choice="{theme}"', self.index)
            self.assertIn(f'swatch-{theme}', self.css)
            self.assertIn(f'"{theme}"', self.js)
        self.assertEqual(self.index, self.app_html)
        self.assertEqual(self.index.count('class="theme-choice"'), 13)

    def test_service_worker_refreshes_menu_data_before_using_offline_copy(self):
        self.assertIn('const CACHE = "nynas-v2-shell-v7";', self.sw)
        self.assertIn('url.pathname.endsWith("/data/menu.json")', self.sw)
        self.assertIn('fetch(request, { cache: "no-store" })', self.sw)
        self.assertIn('if (cached) return cached;', self.sw)

    def test_bus_schedule_is_present(self):
        for time in ("15:40", "15:10", "15:20"):
            self.assertIn(time, self.js)


if __name__ == "__main__":
    unittest.main()
