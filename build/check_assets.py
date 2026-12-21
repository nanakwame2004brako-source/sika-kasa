# Fails if an APK's packed names would not load on Android, or if a file from assets/ is missing.
# Usage: check_assets.py <apk> <assets folder>
import pathlib
import re
import sys
import zipfile

apk, folder = sys.argv[1], pathlib.Path(sys.argv[2])
# orig_filename keeps the stored name; filename has backslashes turned into slashes on Windows.
names = {i.orig_filename for i in zipfile.ZipFile(apk).infolist()}
bad = sorted(n for n in names if "\\" in n)
missing = [p for p in ("assets/" + f.relative_to(folder).as_posix() for f in folder.rglob("*") if f.is_file()) if p not in names]
text = "".join((folder / f).read_text(encoding="utf-8") for f in ("index.html", "app.css", "app.js", "fx.js", "sms.js"))
used = set(re.findall(r"(?:img|fonts)/[\w/.-]+\.(?:svg|png|webp|ttf)", text))
lost = sorted(u for u in used if "assets/" + u not in names)
if bad or missing or lost:
    sys.exit(f"BAD APK: {len(bad)} names with a backslash {bad[:3]}, missing {missing[:5]}, used but not packed {lost}")
print(f"assets ok: {len(names)} entries, {len(used)} pictures and fonts named in the code, all packed")
