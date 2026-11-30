import json, csv, math, sys, re
from collections import defaultdict
SRC = sys.argv[1]; OUT = sys.argv[2]

def hav(a, b, c, d):
    R=6371; p1,p2=math.radians(a),math.radians(c); dp=p2-p1; dl=math.radians(d-b)
    x=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(x))

def tmin(s):
    if not s or s == "None": return -1
    m = re.match(r'^(\d{1,2}):(\d{2})', s)
    return int(m.group(1))*60+int(m.group(2)) if m else -1

def title(s):
    s = re.sub(r"\s+", " ", (s or "").strip())
    words = s.split(" ")
    out = []
    for w in words:
        u = w.upper().strip(".")
        if u in ("JN","JN.","JNCT"): out.append("Junction")
        elif u == "CANTT": out.append("Cantt")
        elif u in ("TERM","TERMINUS"): out.append("Terminus")
        elif w.isupper() and len(w) >= 3 and u not in ("LTT","CSMT","MGR","NJP","CST","LTT.","AC","SF","DMU","MEMU","DEMU","EMU"): out.append(w.capitalize())
        else: out.append(w)
    return " ".join(out)

# ---- stations
st = json.load(open(f"{SRC}/railways/stations.json"))
stations = {}
for f in st["features"]:
    g = f.get("geometry"); p = f["properties"]
    if not g or not g.get("coordinates"): continue
    lng, lat = g["coordinates"][:2]
    if not (6 <= lat <= 37.5 and 68 <= lng <= 98): continue
    stations[p["code"]] = dict(name=p.get("name") or p["code"], state=p.get("state") or "", lat=round(lat,5), lng=round(lng,5))

# ---- trains meta
tr = json.load(open(f"{SRC}/railways/trains.json"))
meta = {}
for f in tr["features"]:
    p = f["properties"]
    cls = [c for k,c in (("first_ac","1A"),("second_ac","2A"),("third_ac","3A"),("chair_car","CC"),("sleeper","SL"),("first_class","FC")) if p.get(k)]
    meta[p["number"]] = dict(name=p.get("name") or "", type=p.get("type") or "", classes=cls, distance=p.get("distance") or 0)

# ---- schedules
sch = json.load(open(f"{SRC}/railways/schedules.json"))
by_train = defaultdict(list)
for r in sch:
    by_train[r["train_number"]].append(r)

trains = []
count = defaultdict(int)
icount = defaultdict(int)
INTER = {'EXP','SF','RAJ','SHTB','JSHTB','DRNT','GR','MAIL','DUR','GBR'}
for num, rows in by_train.items():
    rows.sort(key=lambda r: r["id"])
    stops = []
    seen = set()
    for r in rows:
        c = r["station_code"]
        if c not in stations or c in seen: continue
        seen.add(c)
        day = r.get("day") or 1
        try: day = int(day)
        except: day = 1
        stops.append([c, tmin(r.get("arrival")), tmin(r.get("departure")), day])
    if len(stops) < 2: continue
    # skip suburban/local shuttle categories which are noise for intercity planning
    m = meta.get(num, {})
    typ = (m.get("type") or "").upper()
    if typ in ("HYD","DEL","MMTS","SUB"): continue
    # cumulative distance from coordinates (x1.15 track factor)
    cum = 0.0; prev=None
    for s in stops:
        if prev:
            a=stations[prev]; b=stations[s[0]]
            cum += hav(a["lat"],a["lng"],b["lat"],b["lng"])*1.15
        s.append(int(round(cum))); prev=s[0]
    for i,s in enumerate(stops):
        halt = 1 if (i == 0 or i == len(stops)-1 or s[1] < 0 or s[2] < 0 or s[1] != s[2]) else 0
        s.append(halt)
    for s in stops:
        if not s[5]: continue
        count[s[0]] += 1
        if typ in INTER: icount[s[0]] += 1
    stops = [x[:5] for x in stops if x[5]]
    if len(stops) < 2: continue
    trains.append(dict(n=num, name=title((m.get("name") or rows[0].get("train_name") or num).replace(" Exp", " Express").replace(" EXP", " Express").replace("Express Express","Express").replace("Expressress","Express").strip()), type=typ, cls=m.get("classes", []), s=stops))

st_out = [[c, title(v["name"]), v["state"], v["lat"], v["lng"], count.get(c,0), icount.get(c,0)] for c,v in stations.items()]
st_out.sort(key=lambda x: -x[5])
json.dump(st_out, open(f"{OUT}/stations.json","w"), separators=(",",":"), ensure_ascii=False)
json.dump(trains, open(f"{OUT}/trains.json","w"), separators=(",",":"), ensure_ascii=False)

# ---- airports
air = []
with open(f"{SRC}/ourairports-data/airports.csv", newline="", encoding="utf-8") as fh:
    for r in csv.DictReader(fh):
        if r["iso_country"] != "IN" or not r["iata_code"] or r["type"] not in ("large_airport","medium_airport","small_airport"): continue
        if r["scheduled_service"] != "yes": continue
        air.append([r["iata_code"], r["name"], r["municipality"] or "", round(float(r["latitude_deg"]),5), round(float(r["longitude_deg"]),5), r["type"].split("_")[0]])
json.dump(air, open(f"{OUT}/airports.json","w"), separators=(",",":"), ensure_ascii=False)
print("stations", len(st_out), "with trains", sum(1 for s in st_out if s[5]), "trains", len(trains), "airports", len(air))
