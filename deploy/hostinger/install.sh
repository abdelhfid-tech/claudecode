#!/usr/bin/env bash
# Installe (ou met à jour) le radar sur un serveur Ubuntu ou Debian, par exemple un VPS Hostinger.
#   - code dans /opt/radar-decalage (copie du dépôt, mise à jour en relançant ce script) ;
#   - données dans /var/lib/radar-decalage, jamais sur GitHub (dépôt public ou privé) ;
#   - collecte par cron sous un utilisateur système dédié « radar », sans droits d'administration.
# Usage : sudo bash install.sh        (relancer le même script pour mettre à jour)
# Dépôt privé : clé de déploiement en lecture seule, REPO_URL=git@github.com:… et GIT_SSH_COMMAND
# (deploy/README.md, « Si le dépôt est privé »).
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/abdelhfid-tech/claudecode.git}"
# Branche par défaut d'une première installation : à passer à « main » une fois la branche fusionnée.
DEFAULT_BRANCH=claude/social-trends-europe-francophonie-qqsste
APP_DIR=/opt/radar-decalage
DATA_DIR=/var/lib/radar-decalage
LOG_DIR=/var/log/radar-decalage
ENV_FILE=/etc/radar-decalage.env
RUN_USER=radar

if [ "$(id -u)" -ne 0 ]; then echo "Lancez ce script en administrateur : sudo bash install.sh" >&2; exit 1; fi
command -v git >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq git; }
[ -d /etc/cron.d ] && command -v cron >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq cron; }
# Python 3.11 ou plus (Ubuntu 22.04 n'a que 3.10 par défaut : python3.11 y est installé à côté).
has_python() {
  for py in python3.13 python3.12 python3.11 python3; do
    command -v "$py" >/dev/null 2>&1 && "$py" -c 'import sys; sys.exit(sys.version_info < (3, 11))' && return 0
  done
  return 1
}
has_python || { apt-get update -qq && { apt-get install -y -qq python3.11 || apt-get install -y -qq python3; }; }
has_python || { echo "Python 3.11 ou plus est requis et n'a pas pu être installé." >&2; exit 1; }

id -u "$RUN_USER" >/dev/null 2>&1 || useradd --system --home-dir "$DATA_DIR" --shell /usr/sbin/nologin "$RUN_USER"

# Branche suivie, dans cet ordre : variable BRANCH, RADAR_BRANCH dans le fichier de réglages,
# branche de l'installation existante, branche par défaut ci-dessus.
if [ -z "${BRANCH:-}" ] && [ -r "$ENV_FILE" ]; then
  BRANCH="$(sed -n 's/^RADAR_BRANCH=//p' "$ENV_FILE" | tail -n 1 | tr -d "\"' ")"
fi
if [ -z "${BRANCH:-}" ] && [ -d "$APP_DIR/.git" ]; then
  BRANCH="$(git -C "$APP_DIR" config --get radar.branche || true)"
fi
BRANCH="${BRANCH:-$DEFAULT_BRANCH}"
# Une branche fusionnée puis supprimée ne doit pas casser la mise à jour : on passe alors à main.
rc=0
git ls-remote --exit-code --heads "$REPO_URL" "$BRANCH" >/dev/null 2>&1 || rc=$?
if [ "$rc" = 2 ] && [ "$BRANCH" != main ]; then
  echo "La branche « $BRANCH » n'existe plus sur GitHub (fusionnée ?) : installation depuis « main »." >&2
  BRANCH=main
elif [ "$rc" != 0 ]; then
  echo "GitHub injoignable, branche « $BRANCH » introuvable, ou accès refusé à $REPO_URL : vérifiez la connexion, puis relancez." >&2
  echo "Si le dépôt est privé : clé de déploiement, REPO_URL=git@github.com:… et GIT_SSH_COMMAND (deploy/README.md, « Si le dépôt est privé »)." >&2
  exit 1
fi

if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch -q --depth 1 origin "$BRANCH" || {
    echo "Mise à jour impossible : GitHub refuse ou ne répond pas pour $(git -C "$APP_DIR" remote get-url origin)." >&2
    echo "Si le dépôt est devenu privé : sudo git -C $APP_DIR remote set-url origin <adresse git@github.com:…>, puis la clé de déploiement (deploy/README.md, « Si le dépôt est privé »)." >&2
    exit 1
  }
  git -C "$APP_DIR" checkout -q --force FETCH_HEAD
  echo "Code mis à jour ($BRANCH) : $(git -C "$APP_DIR" log -1 --format='%h %s')"
else
  git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$APP_DIR" || {
    echo "Clone impossible depuis $REPO_URL. Si le dépôt est privé : clé de déploiement (deploy/README.md, « Si le dépôt est privé »)." >&2
    exit 1
  }
  echo "Code installé ($BRANCH) : $(git -C "$APP_DIR" log -1 --format='%h %s')"
fi
git -C "$APP_DIR" config radar.branche "$BRANCH"

install -d -m 750 -o "$RUN_USER" -g "$RUN_USER" "$DATA_DIR"
install -d -m 750 -o "$RUN_USER" -g "$RUN_USER" "$DATA_DIR/config"   # vos réglages privés (assortiment.toml…)
install -d -m 750 -o "$RUN_USER" -g "$RUN_USER" "$LOG_DIR"
# Un ancien « radar-run » lancé en administrateur a pu laisser des fichiers à root : on les rend au radar.
chown -R "$RUN_USER:$RUN_USER" "$DATA_DIR" "$LOG_DIR"
[ -f "$ENV_FILE" ] || install -m 640 -o root -g "$RUN_USER" "$APP_DIR/deploy/hostinger/radar.env.example" "$ENV_FILE"
[ -f "$DATA_DIR/profile.toml" ] || install -m 640 -o "$RUN_USER" -g "$RUN_USER" \
  "$APP_DIR/plugins/radar-decalage/config/profile.example.toml" "$DATA_DIR/profile.toml"

install -m 755 "$APP_DIR/deploy/hostinger/radar-run" /usr/local/bin/radar-run
install -m 644 "$APP_DIR/deploy/hostinger/radar-decalage.cron" /etc/cron.d/radar-decalage
install -m 644 "$APP_DIR/deploy/hostinger/radar-decalage.logrotate" /etc/logrotate.d/radar-decalage

echo
echo "Vérifications :"
runuser -u "$RUN_USER" -- /usr/local/bin/radar-run rules
runuser -u "$RUN_USER" -- /usr/local/bin/radar-run sources | sed 's/^/  /'
echo
echo "Installation terminée. Collecte chaque jour à 05:17 (heure du serveur), tendances toutes les 2 heures."
echo "Le lundi : relevés de la semaine à 04:23, collecte du jour et rattrapage à 05:17, puis détection, règles et plan de la semaine à la suite à partir de 05:57."
echo "  Premier relevé tout de suite (environ 20 min) : sudo radar-run collect"
echo "  État du pilote de 14 jours                   : sudo radar-run health"
echo "  Réglages (webhook n8n)                       : sudo nano $ENV_FILE"
echo "  Essai de la liaison avec n8n                 : sudo radar-run liaison"
