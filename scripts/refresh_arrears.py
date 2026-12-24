"""Derive a quarterly basis-point comparison from the public CMHC publication."""
import datetime as dt
from decimal import Decimal
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urljoin, urlparse
import openpyxl

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'web'/'arrears'
CFG=json.loads((ROOT/'arrears.json').read_text())
TERMS='https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data/cmhc-licence-agreement-use-of-data'

def check(valid,message):
    if not valid:
        raise ValueError(message)

def read(url):
    check(urlparse(url).hostname in ('www.cmhc-schl.gc.ca','assets.cmhc-schl.gc.ca'),'unexpected publisher')
    return subprocess.check_output(['curl','--fail','--location','--silent','--show-error','--proto','=https',
                                    '--proto-redir','=https','--retry','2','--max-time','150',url])

def publication(source):
    page=read(source).decode()
    pub=re.search(r'<dt>Date Published:</dt>\s*<dd>([^<]+)</dd>',page)
    doc=re.search(r'<input id="document-id"[^>]+value="([\da-f-]+)"',page)
    check(pub and doc and 'Equifax Canada' in page,'publication metadata missing')
    date=dt.datetime.strptime(pub[1],'%B %d, %Y').date().isoformat()
    # This is the public link used by the publication's Download button.
    route='/api/Sitecore/PubsAndReports/GetReportFileUrl?documentId='+doc[1]+'&contextLanguage=en'
    asset=urljoin(source,json.loads(read(urljoin(source,route))))
    check(urlparse(asset).path.endswith('.xlsx'),'unexpected publication format')
    return date,read(asset)

def quarter(q):
    check(re.fullmatch(r'\d{4}Q[1-4]',q),'invalid quarter')
    return int(q[:4])*4+int(q[-1])-1

def per_ten_thousand(x):
    n=Decimal(str(x))*100
    check(0<=n<=10000 and n==int(n),'unexpected rate precision or bounds')
    return int(n)

def parse(raw,date,config=CFG):
    book=openpyxl.load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
    check(book.sheetnames==['Mortgage delinquency rate'],'workbook changed')
    rows=list(book.active.values)
    book.close()
    check('Mortgage delinquency rate (%)' in rows[1] and rows[4][1]=='Geography','unexpected unit')
    dates=list(rows[4][2:])
    check(len(dates)>=56 and dates[0]=='2012Q3','missing history')
    check([quarter(q) for q in dates]==list(range(quarter(dates[0]),quarter(dates[-1])+1)),'gap in quarters')
    check(quarter(dates[-1])<dt.date.fromisoformat(date).year*4+(dt.date.fromisoformat(date).month-1)//3,'observation after publication')
    notes=' '.join(str(r[1]) for r in rows if r[1])
    check('90 days or more' in notes and 'Seasonal effects have not been removed' in notes and
          'Source: Equifax Canada' in notes and dates[-1].replace('Q',' Q') in notes,'definition or title changed')
    group='National'
    areas={}
    for row in rows[5:]:
        key=row[1]
        if key is None:break
        if key in ('Provinces','Selected Metropolitan Areas'):
            group=key
            continue
        check(key not in areas and len(row[2:])==len(dates),'duplicate or incomplete area')
        values=[per_ten_thousand(v) for v in row[2:]]
        areas[key]=dict(group=group,per10000=values,
            yearly=[v-values[i-4] if i>=4 else None for i,v in enumerate(values)])
    check(len(areas)>=config['minimum_areas'] and areas['Canada']['group']=='National' and
          sum(v['group']=='Provinces' for v in areas.values())==10,'incomplete geography coverage')
    check(set(config['shortcuts'])<=set(areas),'invalid area shortcut')
    check(all(2012<=y<=int(dates[-1][:4]) for y in config['baseline_years']),'invalid baseline year')
    title='Mortgage Delinquency Rate: Canada, Provinces and CMAs'
    notice=('Adapted from Canada Mortgage and Housing Corporation, '+title+', '+dates[-1]+'. '
            'This does not constitute an endorsement by Canada Mortgage and Housing Corporation of this product.')
    return dict(areas=areas,dates=dates,asof=dates[-1],published=date,source=config['source'],terms=TERMS,
                attribution=notice,provider='Equifax Canada',shortcuts=config['shortcuts'],baselines=config['baseline_years'])

def digest(blob):
    return hashlib.sha256(blob).hexdigest()

def encoded(obj):
    return (json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n').encode()

def replace(path,data):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        f.write(data)
    os.replace(f.name,path)

def publish(d,source_sha,folder=OUT):
    (folder/'archive').mkdir(parents=True,exist_ok=True)
    path=folder/'status.json'
    log=json.loads(path.read_bytes())['editions'] if path.exists() else []
    for entry in log:
        check(digest((folder/entry['file']).read_bytes())==entry['sha256'],'archive checksum mismatch')
    if log:
        prev=json.loads((folder/log[-1]['file']).read_bytes())
        check(d['asof']>=prev['asof'] and d['published']>=prev['published'],'source regressed')
        check(set(prev['areas'])<=set(d['areas']),'coverage fell')
    data=encoded(d)
    stamp=dict(checked_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),asof=d['asof'],
               published=d['published'],areas=len(d['areas']),source_sha256=source_sha,sha256=digest(data))
    if not log or log[-1]['sha256']!=stamp['sha256']:
        name='archive/'+stamp['sha256']+'.json'
        if not (folder/name).exists():replace(folder/name,data)
        check((folder/name).read_bytes()==data,'edition mismatch')
        log.append(dict(stamp,file=name))
    replace(path,encoded(dict(stamp,editions=log)))
    print(stamp)

def main():
    date,raw=publication(CFG['source'])
    publish(parse(raw,date),digest(raw))

if __name__=='__main__':
    main()
