::ReforgedUniversalPerks.HooksMod.hook("scripts/states/world_state", function(q) {
	q.startNewCampaign = @(__original) function()
	{
		if (::ReforgedUniversalPerks.PendingSelection != null)
		{
			::ReforgedUniversalPerks.saveSelectionToWorldFlags(::ReforgedUniversalPerks.PendingSelection);
			::ReforgedUniversalPerks.PendingSelection = null;
		}

		__original();
	}
});
