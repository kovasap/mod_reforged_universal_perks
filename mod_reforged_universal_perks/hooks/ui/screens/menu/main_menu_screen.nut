::ReforgedUniversalPerks.HooksMod.hook("scripts/ui/screens/menu/main_menu_screen", function(q) {
	q.showNewCampaignMenu = @(__original) function()
	{
		__original();

		if (::ReforgedUniversalPerks.UI.Screen.isConnected())
		{
			::ReforgedUniversalPerks.ensureNestedTooltipsInitialized();
			::ReforgedUniversalPerks.UI.Screen.show(::ReforgedUniversalPerks.getUIData());
		}
	}

	q.hideNewCampaignMenu = @(__original) function()
	{
		if (::ReforgedUniversalPerks.UI.Screen.isConnected())
		{
			::ReforgedUniversalPerks.UI.Screen.hide();
		}

		__original();
	}

	q.hideNewCampaignModule = @(__original) function()
	{
		if (::ReforgedUniversalPerks.UI.Screen.isConnected())
		{
			::ReforgedUniversalPerks.UI.Screen.hide();
		}

		__original();
	}

	q.hide = @(__original) function()
	{
		if (::ReforgedUniversalPerks.UI.Screen.isConnected())
		{
			::ReforgedUniversalPerks.UI.Screen.hide();
		}

		__original();
	}
});
