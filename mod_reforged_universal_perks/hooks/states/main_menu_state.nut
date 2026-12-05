::ReforgedUniversalPerks.HooksMod.hook("scripts/states/main_menu_state", function(q) {
	q.m.RUP_UniversalPerksShown <- false;
	q.m.RUP_IsConfirming <- false;
	q.m.RUP_TempSettings <- null;

	q.onShow = @(__original) function()
	{
		this.m.RUP_UniversalPerksShown = false;
		this.m.RUP_IsConfirming = false;
		this.m.RUP_TempSettings = null;
		__original();
	}

	q.campaign_menu_module_onCancelPressed = @(__original) function()
	{
		this.m.RUP_UniversalPerksShown = false;
		this.m.RUP_TempSettings = null;
		__original();
	}

	q.msu_settings_screen_onCancelPressed = @(__original) function()
	{
		this.m.RUP_UniversalPerksShown = false;
		this.m.RUP_TempSettings = null;
		__original();
	}

	q.campaign_menu_module_onStartPressed = @(__original) function( _settings )
	{
		if (this.m.RUP_UniversalPerksShown)
		{
			__original(_settings);
			return;
		}

		this.m.RUP_TempSettings = _settings;
		this.m.RUP_UniversalPerksShown = true;

		local screen = ::ReforgedUniversalPerks.UI.Screen;
		screen.setOnPreviousPressedListener(this.rup_universal_perks_screen_onPreviousPressed.bindenv(this));
		screen.setOnStartPressedListener(this.rup_universal_perks_screen_onStartPressed.bindenv(this));

		this.m.MainMenuScreen.hideNewCampaignModule();

		local hasNextStep = ::MSU.System.ModSettings.isVisibleWithFlags(::MSU.SettingsFlags.NewCampaign);
		screen.show(::ReforgedUniversalPerks.getUIData(hasNextStep));

		this.m.MenuStack.push(function ()
		{
			::ReforgedUniversalPerks.UI.Screen.hide();
			if (!this.m.RUP_IsConfirming)
			{
				this.m.RUP_UniversalPerksShown = false;
				this.m.RUP_TempSettings = null;
				this.m.MainMenuScreen.showNewCampaignModule();
			}
		}, function ()
		{
			return !::ReforgedUniversalPerks.UI.Screen.isAnimating();
		});
	}

	q.rup_universal_perks_screen_onPreviousPressed <- function()
	{
		this.m.MenuStack.pop();
	}

	q.rup_universal_perks_screen_onStartPressed <- function()
	{
		if (::ReforgedUniversalPerks.UI.Screen.isAnimating())
		{
			return;
		}

		local settings = this.m.RUP_TempSettings;
		this.m.RUP_IsConfirming = true;
		this.m.MenuStack.pop();
		this.m.RUP_IsConfirming = false;

		if (settings != null)
		{
			this.m.RUP_TempSettings = null;
			this.campaign_menu_module_onStartPressed(settings);
		}
	}
});
