import io
import os
from pathlib import Path
import sys

if isinstance(sys.stdout, io.TextIOWrapper):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if isinstance(sys.stderr, io.TextIOWrapper):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

from gumballzpetitplanet.paths import app_root

project_dir = app_root()

if not os.environ.get("MAAFW_BINARY_PATH"):
    for maafw_dir in (project_dir / "maafw", Path.cwd() / "maafw"):
        if maafw_dir.is_dir():
            os.environ["MAAFW_BINARY_PATH"] = str(maafw_dir)
            break

from maa.agent.agent_server import AgentServer
from maa.tasker import Tasker

import gumballzpetitplanet.agent.action.bazaar_bridge_fishing
import gumballzpetitplanet.agent.action.claim_tasks
import gumballzpetitplanet.agent.action.close_game
import gumballzpetitplanet.agent.action.coastal_fishing
import gumballzpetitplanet.agent.action.cooking
import gumballzpetitplanet.agent.action.daily_config
import gumballzpetitplanet.agent.action.daily_tasks
import gumballzpetitplanet.agent.action.exploration
import gumballzpetitplanet.agent.action.fishing
import gumballzpetitplanet.agent.action.game_key
import gumballzpetitplanet.agent.action.shop_bulk_buy
import gumballzpetitplanet.agent.action.start_game
import gumballzpetitplanet.agent.recognition.ui_template


def main():
    agent_log_dir = project_dir / "debug" / "agent"
    agent_log_dir.mkdir(parents=True, exist_ok=True)
    Tasker.set_log_dir(str(agent_log_dir))
    if len(sys.argv) < 2:
        print("Usage: python main.py <socket_id>")
        print("socket_id is provided by AgentIdentifier.")
        sys.exit(1)
    socket_id = sys.argv[-1]
    AgentServer.start_up(socket_id)
    AgentServer.join()
    AgentServer.shut_down()


if __name__ == "__main__":
    main()
