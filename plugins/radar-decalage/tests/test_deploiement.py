"""Scripts du serveur (deploy/hostinger) et isolation des tests, sans réseau ni droits d'administration."""

import os
import stat
import subprocess
import sys

from radar import paths

DEPLOY = paths.PLUGIN_ROOT.parents[1] / "deploy" / "hostinger"


def stub(folder, name, body):
    path = folder / name
    path.write_text("#!/bin/sh\n" + body + "\n", encoding="utf-8")
    path.chmod(path.stat().st_mode | stat.S_IEXEC)


def run_wrapper(tmp_path, uid, radar_user_exists=True, runuser=True, *args):
    fake = tmp_path / "bin"
    fake.mkdir(exist_ok=True)
    stub(fake, "id", f'if [ "$1" = "-u" ] && [ -z "$2" ]; then echo {uid}; exit 0; fi\n'
                     f'exit {0 if radar_user_exists else 1}')
    if runuser:
        stub(fake, "runuser", 'echo "RUNUSER $*"')
    env = {**os.environ, "PATH": f"{fake}:{os.path.dirname(sys.executable)}:/usr/bin:/bin",
           "RADAR_APP_DIR": str(paths.PLUGIN_ROOT.parents[1])}
    return subprocess.run(["sh", str(DEPLOY / "radar-run"), *args], capture_output=True, text=True, env=env, timeout=60)


def test_the_tests_never_see_the_real_workspace(tmp_path):
    assert paths.workspace() == (tmp_path / "workspace").resolve()


def test_radar_run_as_root_switches_to_the_radar_user(tmp_path):
    out = run_wrapper(tmp_path, 0, True, True, "collect", "--cadence", "weekly")
    assert out.returncode == 0
    assert out.stdout.strip() == f"RUNUSER -u radar -- {DEPLOY / 'radar-run'} collect --cadence weekly"


def test_radar_run_as_root_refuses_when_it_cannot_switch(tmp_path):
    out = run_wrapper(tmp_path, 0, False, True, "collect")
    assert out.returncode == 1 and "je ne tourne pas en administrateur" in out.stderr
    assert "RUNUSER" not in out.stdout


def test_radar_run_as_a_normal_user_runs_the_radar(tmp_path):
    out = run_wrapper(tmp_path, 1000, True, False, "--version")
    assert out.returncode == 0, out.stderr
    assert out.stdout.strip()


def test_the_cron_runs_real_commands_and_the_monday_chain_in_order():
    from radar import cli

    parser = cli.build_parser()
    commands = next(a for a in parser._actions if a.dest == "command").choices
    lines = [line for line in (DEPLOY / "radar-decalage.cron").read_text(encoding="utf-8").splitlines()
             if line and not line.startswith("#") and "radar-run" in line]
    jobs = []
    for line in lines:
        minute, hour, _dom, _mon, dow, user, _wrapper, *argv = line.split(">>")[0].split()
        assert user == "radar" and argv[0] in commands, line
        parser.parse_args(argv)                       # options connues du CLI
        if hour.isdigit():                            # « */2 » : les tendances du jour, hors de la chaîne
            jobs.append((dow, int(hour) * 60 + int(minute), argv[0], argv[1:]))
    assert any(cmd == "rattrapage" for _, _, cmd, _ in jobs)                    # lot A gardé
    monday = sorted((t, cmd, args) for dow, t, cmd, args in jobs if dow in ("1", "*"))
    order = [cmd if cmd != "collect" else f"collect {args[-1]}" for _, cmd, args in monday]
    chain = ["collect weekly", "collect daily", "detecter", "rules", "semaine", "ledger"]
    assert [c for c in order if c in chain] == chain, order
    anchor = next(args for _, cmd, args in monday if cmd == "ledger")
    assert anchor == ["--anchor"]
