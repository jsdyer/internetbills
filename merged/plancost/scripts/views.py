from html import escape
import json
from pathlib import Path
import subprocess
import shutil
import re
from search_metadata import add_search_metadata

PROJECT = Path(__file__).resolve().parents[1]


def publish_calculator(stage, host, on_coolcode):
    """Build from one source for the standalone routes and the private offer form."""
    info = json.loads((PROJECT / 'tool.json').read_text())
    dest = stage / 'plancost'
    web = PROJECT / 'web'
    if web.is_symlink() or any(path.is_symlink() for path in web.rglob('*')):
        raise ValueError('Plan Cost source must not contain symlinks')
    if dest.exists():
        raise ValueError('Plan Cost route collides with existing web content')
    shutil.copytree(web, dest)
    # The host owns the canonical URLs. Keep the original ID for visit accounting.
    view = dict(host, title=info['title'], description=info['description'],
                url=host['url'] + 'plancost/')
    if on_coolcode and (view['url'] != info['url'] or info['source'] != host['source'] + '/tree/main/merged/plancost'):
        if host['id'] == 'internetbills':
            raise ValueError('Update the Plan Cost source and route')
    reporting = {
        '{{TOOL_ID}}': info['id'],
        '{{SOURCE_URL}}': escape(host['source'].rstrip('/') + '/tree/main/merged/plancost', quote=True),
        '{{VISIT_COUNTER}}': '<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script>' if on_coolcode else '',
        '{{ISSUE_LINK}}': '<a href="https://coolcode.ca/report/?tool=internetbills" referrerpolicy="no-referrer">Report an issue</a>' if on_coolcode else '',
    }
    page = (dest / 'index.html').read_text()
    for token, value in reporting.items():
        page = page.replace(token, value)
    page = page.replace('{{TITLE}}', escape(view['title'])).replace('{{DESCRIPTION}}', escape(view['description']))
    if '{{' in page:
        raise ValueError('Check Plan Cost template placeholders')
    render_views(dest, page, view)
    phone_view(dest, view, reporting)

    # Inert markup only. A click mounts the same form directly in the current tab.
    # No script, separate HTML navigation, private inputs or metrics in this fragment.
    start, end = '<!-- calculator-start -->', '<!-- calculator-end -->'
    if page.count(start) != 1 or page.count(end) != 1:
        raise ValueError('Missing calculator template boundaries')
    form = page.split(start)[1].split(end)[0]
    for token in ('RESULT_HEAD', 'RESULT_COSTS', 'RESULT_BREAK', 'Illustrative comparison'):
        form = form.replace(token, '')
    offers = stage / 'offers/index.html'
    html = offers.read_text()
    marker = '<!-- calculator-form -->'
    if html.count(marker) != 1 or '<script' in form or not form.strip():
        raise ValueError('Check inline calculator template')
    offers.write_text(html.replace(marker, form))


def render_views(stage, template, tool):
    examples = json.loads((stage/'examples.json').read_text())
    names = [example['slug'] for example in examples]
    if (not names or len(set(names)) != len(names)
            or any(not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*', name) or (stage / name).exists() for name in names)):
        raise ValueError('Use distinct, safe Plan Cost example slugs')
    # Share arithmetic with the interactive form when generating each indexable result.
    rendered = subprocess.check_output(['node', str(Path(__file__).parent/'render.mjs'), str(stage)], text=True)
    cards = json.loads(rendered)
    for slug, example in [('',examples[0]), *[(e['slug'],e) for e in examples]]:
        base = '../' if slug else './'
        folder = stage/slug
        folder.mkdir(exist_ok=True)
        page = template.replace('ASSET_BASE',base)
        title = example['title'] if slug else tool['title']
        desc = example['description'] if slug else tool['description']
        view = dict(tool, title=title, description=desc, url=tool['url']+(slug+'/' if slug else ''))
        if slug:
            page=page.replace(escape(tool['title']),escape(title)).replace(escape(tool['description']),escape(desc))
        summary=cards[example['slug']]
        links=''.join(f'<a href="{base}{e["slug"]}/">{escape(e["title"])}</a>' for e in examples)
        for token, val in {'EXAMPLE_SLUG':example['slug'],'RESULT_HEAD':summary['headline'],'RESULT_COSTS':summary['totals'],'RESULT_BREAK':summary['crossover']}.items():
            page=page.replace(token,escape(val))
        page=page.replace('EXAMPLE_LINKS',links)
        (folder/'index.html').write_text(add_search_metadata(page,view,category='FinanceApplication'))

def phone_view(stage, tool, reporting):
    """Publish the device decision separately with the same model used for editing."""
    view = dict(tool, title='Buy a phone outright or finance it in Canada?',
                description='Compare a phone offer with your current plan. Check the store card, buyout, return value and the cost of losing your old rate.',
                url=tool['url']+'phone-deal/')
    values = json.loads(subprocess.check_output(
        ['node', str(Path(__file__).parent/'phone-render.mjs')], text=True))
    html = (stage/'phone-deal/index.html').read_text()
    for token, value in reporting.items():
        html = html.replace(token, value)
    for key, label, value in values['phoneFields']:
        is_use = key == 'use'
        is_term = key == 'months'
        kind = 'range' if is_use else 'number'
        step = 1 if is_use or is_term else '0.01'
        low, high = (1, 120) if is_term else (0, 100 if is_use else 100000)
        mode = 'numeric' if is_term or is_use else 'decimal'
        prefix = '' if is_use or is_term else '<i aria-hidden="true">$</i>'
        field = (f'<label for="{key}">{escape(label)}</label><div class="input">{prefix}'
                 f'<input id="{key}" name="{key}" type="{kind}" inputmode="{mode}" value="{value}"'
                 f' min="{low}" max="{high}" step="{step}"'+ ('>' if is_use else ' required>')+'</div>')
        html = html.replace('<!-- field '+key+' -->',field)
    for k,v in [('TITLE',view['title']),('DESCRIPTION',view['description']),
                ('EXAMPLE',values['example'])]:
        html = html.replace('{{'+k+'}}',escape(v))
    if '{{' in html or '<!-- field' in html:
        raise ValueError('Incomplete phone deal page')
    (stage/'phone-deal/index.html').write_text(add_search_metadata(html,view,category='FinanceApplication'))
