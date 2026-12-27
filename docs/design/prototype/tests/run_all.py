"""依次跑原型的全部检查，有一项没过就以 1 退出。"""
import subprocess
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
failed = []
for name in ("pages.py", "flows_main.py", "flows_more.py", "flows_motion.py"):
    print(f"── {name}", flush=True)
    if subprocess.run([sys.executable, str(here / name)]).returncode:
        failed.append(name)
print("全部通过" if not failed else "没过：" + "、".join(failed))
sys.exit(1 if failed else 0)
