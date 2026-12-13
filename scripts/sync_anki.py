#!/usr/bin/env python3
"""Import reviewed PCA card sources into the local Anki collection."""

import argparse
from collections import Counter
from html import escape
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "http://127.0.0.1:8765"
DEFAULT_APP_URL = "https://kawadaetal.github.io/gcp-certification-study/"
MODEL = "GCP-PCA-Card"
TEMPLATE = "PCA"
FIELDS = {
    "CardID": "id",
    "Category": "category",
    "Topic": "topic",
    "Question": "question",
    "Answer": "answer",
    "Reason": "reason",
    "FlipPoint": "flip_point",
    "SourceRef": "source_ref",
    "DiagramSVG": "diagram_svg",
}
CATEGORIES = {
    "設計即断": "decision",
    "条件反転": "flip",
    "切り分け": "triage",
    "ひっかけ": "trap",
}
MANAGED_TAG_PREFIXES = ("gcp::", "week::", "domain::", "type::")
SVG_ELEMENTS = {
    "svg": {"viewBox", "width", "height", "role", "aria-label"},
    "rect": {"class", "x", "y", "width", "height", "rx"},
    "text": {"class", "x", "y"},
    "path": {"class", "d"},
}

FRONT = """<main class="pca">
<header class="pca-head"><span class="category">{{Category}}</span><span class="topic">{{Topic}}</span></header>
<section class="block question-block">
  <div class="label">問題</div>
  <div class="question">{{Question}}</div>
</section>
</main>"""

BACK = """<main class="pca">
<header class="pca-head"><span class="category">{{Category}}</span><span class="topic">{{Topic}}</span></header>
<section class="block question-block back-question">
  <div class="label">問題</div>
  <div class="question">{{Question}}</div>
</section>
<section class="block answer-block" id="answer">
  <div class="label">結論</div>
  <div class="answer">{{Answer}}</div>
</section>
<section class="block reason-block">
  <div class="label">理由・仕組み</div>
  <div class="reason">{{Reason}}</div>
</section>
{{#FlipPoint}}<section class="block flip-block">
  <div class="label">条件反転・境界ケース</div>
  <div class="flip">{{FlipPoint}}</div>
</section>{{/FlipPoint}}
<footer class="reference">{{SourceRef}}</footer>
</main>"""

CSS = """:root {
    --pca-bg-light: #ffffff;
    --pca-bg-dark: #151a17;
    --pca-surface-light: #f6f7f6;
    --pca-surface-dark: #1f2622;
    --pca-accent-surface-light: #edf6f0;
    --pca-accent-surface-dark: #1d3126;
    --pca-border-light: #dae3dd;
    --pca-border-dark: #2f3d35;
    --pca-ink-light: #1b211e;
    --pca-ink-dark: #edf2ee;
    --pca-muted-light: #5d645f;
    --pca-muted-dark: #aeb8b1;
    --pca-green-light: #136843;
    --pca-green-dark: #87e3ab;
    --pca-chip-bg-light: #d2f2de;
    --pca-chip-bg-dark: #214030;
    --pca-chip-ink-light: #136843;
    --pca-chip-ink-dark: #b9f3ce;

    --pca-bg: var(--pca-bg-light);
    --pca-surface: var(--pca-surface-light);
    --pca-accent-surface: var(--pca-accent-surface-light);
    --pca-border: var(--pca-border-light);
    --pca-ink: var(--pca-ink-light);
    --pca-muted: var(--pca-muted-light);
    --pca-green: var(--pca-green-light);
    --pca-chip-bg: var(--pca-chip-bg-light);
    --pca-chip-ink: var(--pca-chip-ink-light);
    color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
    :root {
        --pca-bg: var(--pca-bg-dark);
        --pca-surface: var(--pca-surface-dark);
        --pca-accent-surface: var(--pca-accent-surface-dark);
        --pca-border: var(--pca-border-dark);
        --pca-ink: var(--pca-ink-dark);
        --pca-muted: var(--pca-muted-dark);
        --pca-green: var(--pca-green-dark);
        --pca-chip-bg: var(--pca-chip-bg-dark);
        --pca-chip-ink: var(--pca-chip-ink-dark);
    }
}
.card.nightMode, .nightMode .card {
    --pca-bg: var(--pca-bg-dark);
    --pca-surface: var(--pca-surface-dark);
    --pca-accent-surface: var(--pca-accent-surface-dark);
    --pca-border: var(--pca-border-dark);
    --pca-ink: var(--pca-ink-dark);
    --pca-muted: var(--pca-muted-dark);
    --pca-green: var(--pca-green-dark);
    --pca-chip-bg: var(--pca-chip-bg-dark);
    --pca-chip-ink: var(--pca-chip-ink-dark);
}
.card {
    margin: 0;
    background: var(--pca-bg);
    color: var(--pca-ink);
    font: 17px/1.72 -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif;
}
.pca {
    max-width: 40rem;
    margin: 0 auto;
    padding: 1.1rem 1rem 1.4rem;
    text-align: left;
    display: grid;
    gap: .85rem;
}
.pca-head {
    display: flex;
    flex-wrap: wrap;
    gap: .4rem .65rem;
    align-items: center;
    font-size: .82rem;
}
.pca .category {
    padding: .12rem .6rem;
    border-radius: .4rem;
    background: var(--pca-chip-bg);
    color: var(--pca-chip-ink);
    font-weight: 650;
}
.pca .topic {
    color: var(--pca-muted);
    font-weight: 500;
}
.pca .block {
    padding: .85rem 1rem;
    border-radius: .75rem;
    border: 1px solid var(--pca-border);
    background: var(--pca-bg);
    overflow-wrap: anywhere;
}
.pca .label {
    font-size: .78rem;
    font-weight: 650;
    color: var(--pca-muted);
    margin-bottom: .35rem;
}
.pca .question-block {
    background: var(--pca-surface);
}
.pca .question {
    font-weight: 650;
    font-size: 1.03em;
    line-height: 1.68;
}
.pca .back-question .question {
    font-weight: 500;
    font-size: .95em;
    color: var(--pca-ink);
}
.pca .answer-block {
    background: var(--pca-accent-surface);
    border-color: var(--pca-border);
}
.pca .answer-block .label {
    color: var(--pca-green);
}
.pca .answer {
    font-size: 1.06em;
    font-weight: 650;
    color: var(--pca-green);
    line-height: 1.68;
}
.pca .reason,
.pca .flip {
    font-size: .96em;
    line-height: 1.75;
}
.pca .flip-block {
    background: var(--pca-surface);
}
.pca .reference {
    font-size: .84rem;
    color: var(--pca-muted);
    padding-top: .2rem;
    overflow-wrap: anywhere;
}
.pca .reference a {
    color: var(--pca-green);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
}
"""


def anki(action, **params):
    payload = json.dumps({"action": action, "version": 6, "params": params}).encode("utf-8")
    request = Request(ENDPOINT, data=payload, headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=30) as response:
        reply = json.load(response)
    if reply["error"] is not None:
        raise RuntimeError(f"{action}: {reply['error']}")
    return reply["result"]


def format_source_ref(raw_ref, app_url):
    ref = raw_ref.strip()
    match = re.fullmatch(r"app/#(w[0-9]{2}-p[0-9]+)(/[0-9]+)?", ref)
    if match and app_url:
        unit_id = match.group(1)
        tab = match.group(2) or "/0"
        base = app_url.rstrip("/") + "/"
        href = f"{base}#{unit_id}{tab}"
        return f'<a href="{escape(href, quote=True)}">Web アプリで図解・解説を見る（{escape(unit_id)}）</a>'
    return escape(ref, quote=False)


def load_cards(cards_dir):
    paths = sorted(cards_dir.glob("*.json"))
    if not paths:
        raise ValueError(f"No JSON files found in {cards_dir}")
    cards = {}
    required = set(FIELDS.values()) - {"flip_point", "diagram_svg"}
    for path in paths:
        entries = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(entries, list) or not entries:
            raise ValueError(f"{path}: expected a nonempty JSON array")
        for index, card in enumerate(entries, start=1):
            where = f"{path}, card {index}"
            if not isinstance(card, dict) or any(
                not isinstance(card.get(key), str) or not card[key].strip() for key in required
            ):
                raise ValueError(f"{where}: missing or empty required text field")
            if not isinstance(card.get("flip_point", ""), str):
                raise ValueError(f"{where}: flip_point must be text")
            diagram = card.get("diagram_svg", "")
            if not isinstance(diagram, str):
                raise ValueError(f"{where}: diagram_svg must be text")
            if diagram:
                validate_diagram(diagram, where)
            card_id = card["id"]
            if not re.fullmatch(r"pca-w[0-9]{2}-[0-9]{3}", card_id) or card_id in cards:
                raise ValueError(f"{where}: invalid or duplicate card ID {card_id!r}")
            card_type = CATEGORIES.get(card["category"])
            tags = card.get("tags")
            if not card_type or not isinstance(tags, list) or any(
                not isinstance(tag, str) or not re.fullmatch(r"[a-z0-9:-]+", tag) for tag in tags
            ):
                raise ValueError(f"{where}: invalid category or tag")
            expected = {"gcp::pca", f"week::{card_id.split('-')[1]}", f"type::{card_type}"}
            if not expected.issubset(tags) or not any(tag.startswith("domain::") for tag in tags):
                raise ValueError(f"{where}: missing required tags")
            cards[card_id] = card
    return cards


def validate_diagram(diagram, where):
    if "<!" in diagram or "<?" in diagram:
        raise ValueError(f"{where}: SVG must contain drawing elements only")
    namespace = "{http://www.w3.org/2000/svg}"
    try:
        root = ElementTree.fromstring(diagram)
    except ElementTree.ParseError as exc:
        raise ValueError(f"{where}: invalid SVG: {exc}") from exc
    if root.tag != f"{namespace}svg" or not root.get("aria-label"):
        raise ValueError(f"{where}: expected an SVG with an accessible label")
    for element in root.iter():
        allowed = SVG_ELEMENTS.get(element.tag.removeprefix(namespace))
        if allowed is None or not element.tag.startswith(namespace) or set(element.attrib) - allowed:
            raise ValueError(f"{where}: unsupported SVG element or attribute")


def ensure_model():
    if MODEL not in anki("modelNames"):
        anki(
            "createModel", modelName=MODEL, inOrderFields=list(FIELDS), css=CSS,
            isCloze=False,
            cardTemplates=[{"Name": TEMPLATE, "Front": FRONT, "Back": BACK}],
        )
        return
    templates = anki("modelTemplates", modelName=MODEL)
    fields = anki("modelFieldNames", modelName=MODEL)
    desired_fields = list(FIELDS)
    if fields not in (desired_fields, desired_fields[:-1]) or set(templates) != {TEMPLATE}:
        raise ValueError(f"{MODEL} exists with a different field or template layout")
    if fields == desired_fields[:-1]:
        anki("modelFieldAdd", modelName=MODEL, fieldName="DiagramSVG")
    desired = {"Front": FRONT, "Back": BACK}
    if templates[TEMPLATE] != desired:
        anki("updateModelTemplates", model={"name": MODEL, "templates": {TEMPLATE: desired}})
    if anki("modelStyling", modelName=MODEL)["css"] != CSS:
        anki("updateModelStyling", model={"name": MODEL, "css": CSS})


def existing_notes():
    notes = {}
    ids = anki("findNotes", query=f'note:"{MODEL}"')
    for note in anki("notesInfo", notes=ids) if ids else []:
        card_id = note["fields"]["CardID"]["value"]
        if card_id in notes:
            raise ValueError(f"Anki contains duplicate CardID {card_id!r}")
        notes[card_id] = note
    return notes


def sync(cards, deck, app_url):
    ensure_model()
    existing = existing_notes()
    if deck not in anki("deckNames"):
        anki("createDeck", deck=deck)
    counts = Counter()
    for card_id, card in cards.items():
        fields = {
            field: escape(card.get(key, ""), quote=False).replace("\n", "<br>")
            for field, key in FIELDS.items() if field not in ("DiagramSVG", "SourceRef")
        }
        fields["SourceRef"] = format_source_ref(card.get("source_ref", ""), app_url)
        fields["DiagramSVG"] = card.get("diagram_svg", "")
        tags = set(card["tags"])
        note = existing.get(card_id)
        if note is None:
            anki("addNote", note={
                "deckName": deck, "modelName": MODEL, "fields": fields, "tags": sorted(tags),
            })
            counts["added"] += 1
            continue
        counts["matched"] += 1
        note_id = note["noteId"]
        current_tags = set(note["tags"])
        remove = {tag for tag in current_tags - tags if tag.startswith(MANAGED_TAG_PREFIXES)}
        add = tags - current_tags
        changed = any(fields[field] != note["fields"][field]["value"] for field in fields)
        if changed:
            anki("updateNoteFields", note={"id": note_id, "fields": fields})
        if remove:
            anki("removeTags", notes=[note_id], tags=" ".join(sorted(remove)))
        if add:
            anki("addTags", notes=[note_id], tags=" ".join(sorted(add)))
        counts["updated"] += bool(changed or remove or add)
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--deck", default="GCP::PCA", help="destination for new notes")
    parser.add_argument("--cards-dir", type=Path, default=ROOT / "anki/cards")
    parser.add_argument("--app-url", default=DEFAULT_APP_URL, help="base URL for Study Light diagram links")
    parser.add_argument("--dry-run", action="store_true", help="validate sources without contacting Anki")
    parser.add_argument("--ankiweb-sync", action="store_true", help="sync AnkiWeb after importing")
    args = parser.parse_args()
    if args.dry_run and args.ankiweb_sync:
        parser.error("--ankiweb-sync cannot be combined with --dry-run")
    if not args.deck.strip():
        parser.error("--deck cannot be empty")
    try:
        cards = load_cards(args.cards_dir)
        if args.dry_run:
            print(f"Dry run: {len(cards)} cards validated for {args.deck}.")
            for card in cards.values():
                print(f"  {card['id']}  {card['category']}  {card['topic']}  -> {card['source_ref']}")
            return 0
        counts = sync(cards, args.deck, args.app_url)
        print(f"{args.deck}: {counts['added']} added, {counts['matched']} matched, {counts['updated']} updated.")
        if args.ankiweb_sync:
            anki("sync")
            print("AnkiWeb sync completed.")
        return 0
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"Anki import stopped: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
