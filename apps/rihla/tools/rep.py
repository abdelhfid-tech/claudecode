"""Remplacements exacts : chaque ancien texte doit apparaître une seule fois."""
def rep(path, pairs):
    s = open(path, encoding="utf-8").read()
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            raise SystemExit("%s : %d occurrence(s) de %r" % (path, n, old[:90]))
        s = s.replace(old, new)
    open(path, "w", encoding="utf-8").write(s)
    print("ok", path, len(pairs))
