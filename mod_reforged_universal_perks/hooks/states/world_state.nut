::ReforgedUniversalPerks.HooksMod.hook("scripts/states/world_state", function(q) {
	q.startNewCampaign = @(__original) function()
	{
		::ReforgedUniversalPerks.saveSelectionToWorldFlags(::ReforgedUniversalPerks.LastSelection);
		__original();
	}
});
