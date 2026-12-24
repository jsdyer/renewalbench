#!/usr/bin/env python3
"""Build a browser tool using Python's standard library; no network required."""
from html import escape
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit

from search_metadata import add_search_metadata

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def metadata(root=ROOT):
    tool = json.loads((root / "tool.json").read_text(encoding="utf-8"))
    required = {"id", "title", "description", "category", "tags", "icon", "url", "source", "hosting", "access", "data_info"}
    if not isinstance(tool, dict) or set(tool) != required:
        raise ValueError("tool.json has missing or unknown fields")
    for key in required - {"tags", "data_info"}:
        if not isinstance(tool[key], str) or not tool[key].strip():
            raise ValueError(f"tool.json: {key} must be a nonempty string")
    if not SLUG.fullmatch(tool["id"]) or tool["url"] != f'/{tool["id"]}/' or tool["hosting"] != "project":
        raise ValueError("Use a lowercase tool ID, matching /id/ URL and project hosting")
    if not isinstance(tool["tags"], list) or not all(isinstance(t, str) and t.strip() for t in tool["tags"]):
        raise ValueError("tags must be an array of nonempty strings")
    if tool["access"] != "browser":
        raise ValueError("This starter produces an immediately usable browser tool; use access: browser")
    info = tool["data_info"]
    if (not isinstance(info, dict) or info.get("mode") not in ("snapshot", "live", "local", "reference", "mixed")
            or not isinstance(info.get("detail"), str) or not info["detail"].strip()):
        raise ValueError("Describe the tool's inputs for its homepage card in data_info")
    guide = (root / "README.md").read_text(encoding="utf-8")
    begin, end = "<!-- coolcode:guide -->", "<!-- /coolcode:guide -->"
    if guide.count(begin) != 1 or guide.count(end) != 1 or not guide.partition(begin)[2].partition(end)[0].strip() or guide.index(begin) > guide.index(end):
        raise ValueError("Include a practical README note between the coolcode:guide markers")
    source = urlsplit(tool["source"])
    if source.scheme != "https" or not source.hostname or source.username is not None or any(c.isspace() for c in tool["source"]) or "\\" in tool["source"]:
        raise ValueError("source must be an HTTPS URL without credentials or whitespace")
    return tool


def build(root=ROOT):
    tool = metadata(root)
    output = root / "dist"
    if output.is_symlink():
        raise ValueError("dist must not be a symlink")
    web = root / "web"
    if web.is_symlink() or any(p.is_symlink() for p in web.rglob("*")):
        raise ValueError("web/ must not contain symlinks")
    with tempfile.TemporaryDirectory(prefix="coolcode-tool-") as temporary:
        stage = Path(temporary) / "site"
        shutil.copytree(web, stage)
        index = stage / "index.html"
        page = index.read_text(encoding="utf-8")
        for token, key in {"TITLE": "title", "DESCRIPTION": "description", "TOOL_ID": "id", "SOURCE_URL": "source"}.items():
            placeholder = "{{" + token + "}}"
            if placeholder not in page:
                raise ValueError(f"Missing template placeholder: {placeholder}")
            page = page.replace(placeholder, escape(tool[key], quote=True))
        slug = tool["id"]
        on_coolcode = (
            slug != "coolcode-tool-template"
            and tool["source"].rstrip("/") == f"https://github.com/jsdyer/{slug}"
        )
        reporting = {
            "{{VISIT_COUNTER}}": '<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script>',
            "{{ISSUE_LINK}}": f'<a href="https://coolcode.ca/report/?tool={slug}" referrerpolicy="no-referrer">Report an issue</a>',
        }
        for placeholder, markup in reporting.items():
            if placeholder not in page:
                raise ValueError(f"Missing template placeholder: {placeholder}")
            page = page.replace(placeholder, markup if on_coolcode else "")
        if re.search(r"\{\{[A-Z_]+\}\}", page):
            raise ValueError("Unresolved template placeholder in web/index.html")
        switch_file = 'switching-costs.html'
        switch_tool = {**tool, 'title': 'Canadian mortgage switching cost calculator',
                       'description': 'Compare two fixed mortgage offers in Canada. See when switching saves money after legal fees, cash back repayment and quoted early exit charges.',
                       'url': tool['url'] + switch_file}
        switching = (stage / switch_file).read_text(encoding='utf-8')
        for token, key in {'DESCRIPTION': 'description', 'TOOL_ID': 'id', 'SOURCE_URL': 'source'}.items():
            switching = switching.replace('{{' + token + '}}', escape(switch_tool[key], quote=True))
        for placeholder, markup in reporting.items():
            switching = switching.replace(placeholder, markup if on_coolcode else '')
        if '{{' in switching:
            raise ValueError('Unresolved switching page placeholder')
        (stage / switch_file).write_text(add_search_metadata(switching, switch_tool, category='FinanceApplication'), encoding='utf-8')
        arrears_file = 'arrears.html'
        arrears_tool = {**tool, 'title': 'Quarterly mortgage arrears by area',
                        'description': 'Compare mortgage loans at least 90 days past due in Canada, provinces and selected metropolitan areas across the same quarter in different years.',
                        'url': tool['url'] + arrears_file}
        arrears = (stage / arrears_file).read_text(encoding='utf-8')
        for token, key in {'DESCRIPTION':'description','TOOL_ID':'id','SOURCE_URL':'source'}.items():
            arrears = arrears.replace('{{' + token + '}}', escape(arrears_tool[key], quote=True))
        for placeholder, markup in reporting.items():
            arrears = arrears.replace(placeholder, markup if on_coolcode else '')
        if '{{' in arrears:
            raise ValueError('Unresolved arrears page placeholder')
        (stage / arrears_file).write_text(add_search_metadata(arrears, arrears_tool, category='FinanceApplication'), encoding='utf-8')
        case = json.loads((stage / "use-case.json").read_text(encoding="utf-8"))
        filename = case["slug"] + ".html"
        case_tool = {**tool, "title": case["title"], "description": case["description"],
                     "url": tool["url"] + filename}
        case_page = re.sub(r"<title>.*?</title>", "<title>" + escape(case["title"]) + " · CoolCode</title>", page, count=1)
        case_page = re.sub(r"(<h1\b[^>]*>).*?</h1>", lambda match: match[1] + escape(case["title"]) + "</h1>", case_page, count=1, flags=re.S)
        case_page = case_page.replace('content="' + escape(tool["description"], quote=True) + '"', 'content="' + escape(case["description"], quote=True) + '"', 1)
        case_page = case_page.replace("<body ", '<body data-use-case="' + escape(case["slug"], quote=True) + '" ', 1)
        case_links = '<p class="case-description">' + escape(case["description"]) + '</p><p class="task-links"><a href="#workspace">Compare my renewal quotes</a><a href="./">Open ' + escape(tool["title"]) + '</a></p>'
        case_page = re.sub(r'<p class="intro" data-renewal-intro>.*?</p>', '', case_page, count=1)
        case_page = re.sub(r'<p class="task-links" data-task-links>.*?</p>', lambda _: case_links, case_page, count=1)
        (stage / filename).write_text(add_search_metadata(case_page, case_tool, category="FinanceApplication"), encoding="utf-8")
        start, panel = page.split("<!-- payment-scenarios -->", 1)
        panel, end = panel.split("<!-- /payment-scenarios -->", 1)
        page = (start + end).replace('<div class="notice">', panel + '<div class="notice">', 1)
        page = add_search_metadata(page, tool, category="FinanceApplication")
        index.write_text(page, encoding="utf-8")
        if on_coolcode:
            for target in [index, stage / filename, stage / switch_file, stage / arrears_file]:
                share = ('<meta property="og:image" content="https://coolcode.ca' + tool["url"] +
                         'share.png"><meta property="og:image:alt" content="A house on the Renewal Bench blueprint with a gold key">'
                         '<meta name="twitter:card" content="summary_large_image">')
                target.write_text(target.read_text(encoding='utf-8').replace('</head>', share + '</head>'), encoding='utf-8')
            base = "https://coolcode.ca" + tool["url"]
            urls = [base, base + filename, base + switch_file, base + arrears_file]
            locs = "".join("<url><loc>" + escape(url) + "</loc></url>" for url in urls)
            (stage / "sitemap.xml").write_text(
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + locs + '</urlset>',
                encoding="utf-8")
        (stage / ".nojekyll").touch()
        if output.exists():
            shutil.rmtree(output)
        shutil.copytree(stage, output)
    print(f'Built dist/ for {tool["id"]}')


if __name__ == "__main__":
    try:
        build()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Build failed: {exc}")
