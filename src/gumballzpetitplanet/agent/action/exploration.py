from __future__ import annotations

from maa.custom_action import CustomAction

from gumballzpetitplanet.agent.daily.exploration import Exploration
from gumballzpetitplanet.agent.registration import agent_action


@agent_action("maapetit.exploration")
class ExplorationAction(CustomAction):
    def run(self, context, argv):
        del argv
        return Exploration(context).run_assist()
