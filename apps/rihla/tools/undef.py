"""Liste les fonctions appelées mais jamais définies dans le script de la page (heuristique)."""
import re, sys, pathlib
src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
js = src[src.find("<script>"):]
js = re.sub(r'"(?:[^"\\\n]|\\.)*"', '""', js)
js = re.sub(r"'(?:[^'\\\n]|\\.)*'", "''", js)
js = re.sub(r"`(?:[^`\\]|\\.)*`", "``", js)
defs = set(re.findall(r"\bfunction\s+([A-Za-z_$][\w$]*)", js))
defs |= set(re.findall(r"\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=", js))
for m in re.finditer(r"\b(?:const|let|var)\s+\{([^}]*)\}\s*=", js): defs |= set(re.findall(r"([A-Za-z_$][\w$]*)\s*(?:,|$)", m.group(1)))
defs |= set(re.findall(r"\(\s*([A-Za-z_$][\w$]*)\s*(?:,|\))", js))  # paramètres simples
defs |= set(re.findall(r"([A-Za-z_$][\w$]*)\s*=>", js))
calls = set(re.findall(r"(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(", js))
builtin = set("""if for while switch catch function return typeof new await async Math JSON String Number Boolean Array Object Promise Date Map Set URL Intl isFinite parseFloat parseInt setTimeout clearTimeout requestAnimationFrame encodeURIComponent decodeURIComponent structuredClone Uint8Array Symbol RegExp Error fetch alert confirm atob btoa TextEncoder TextDecoder super import queueMicrotask setInterval clearInterval escape unescape isNaN BigInt Proxy Reflect WeakMap crypto navigator""".split())
miss = sorted(c for c in calls - defs - builtin)
print("\n".join(miss))
