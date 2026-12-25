::ReforgedUniversalPerks.HooksMod.hook("scripts/states/world_state", function(q) {
	q.startNewCampaign = @(__original) function()
	{
		local scenarioID = null;
		if (this.m.CampaignSettings != null && "StartingScenario" in this.m.CampaignSettings && this.m.CampaignSettings.StartingScenario != null)
		{
			scenarioID = this.m.CampaignSettings.StartingScenario.getID();
		}
		::ReforgedUniversalPerks.saveSelectionToWorldFlags(::ReforgedUniversalPerks.LastSelection, scenarioID);
		__original();
	}
});
