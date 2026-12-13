"""Создать отдельный стенд из собранного dist. Весь выпускной каталог остаётся в dist."""
import hashlib
import json
from pathlib import Path
import shutil
import sys
from PIL import Image, ImageOps

target = Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=False)
shutil.copytree("dist", target, dirs_exist_ok=True)
data = target / "data/routes.v1.json"
catalog = json.loads(data.read_text(encoding="utf-8"))
long = dict(catalog["routes"][0])
stops = [stop for route in catalog["routes"] for stop in route["stops"]]
long["stops"] = list({s["placeId"]: s for s in stops}.values())[:10]
for number in range(21, 31):
    catalog["routes"].append(dict(long, id=f"BENCH-{number}", title=f"Испытательная прогулка {number}", recommended=False))
data.write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
manifest = []
for path in sorted((target / "images").glob("*.jpg")):
    with Image.open(path) as source:
        frame = ImageOps.fit(source.convert("RGB"), (1200, 800))
    for quality in range(83, 9, -5):
        frame.save(path, quality=quality, optimize=True)
        if path.stat().st_size <= 200 * 1024:
            break
    assert path.stat().st_size <= 200 * 1024
    manifest.append(dict(path=path.relative_to(target).as_posix(), width=1200, height=800,
                         bytes=path.stat().st_size, sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
print(json.dumps(manifest, indent=2))
