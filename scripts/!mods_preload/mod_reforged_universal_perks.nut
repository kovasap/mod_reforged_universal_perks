::ReforgedUniversalPerks <- {
	ID = "mod_reforged_universal_perks",
	Name = "Reforged Universal Perks",
	Version = "1.0.0",
	UI = {},
	LastSelection = {
		Perks = [],
		PerkGroups = [],
		OriginSuppressed = {}
	},
	LastSelectedOriginID = null,
	PerkTierCache = null,
	OriginPerksCache = null,
	IsProbingOrigin = false,
	OriginBuildDepth = 0,
	ActiveOriginSuppression = null,
	NestedTooltipsInitialized = false,
	ReforgedFirstWorldInitWrapped = false,
	ReforgedAutoConceptsPatched = false,
	PerkTooltipPatched = false
};

::ReforgedUniversalPerks.HooksMod <- ::Hooks.register(
	::ReforgedUniversalPerks.ID,
	::ReforgedUniversalPerks.Version,
	::ReforgedUniversalPerks.Name
);

::ReforgedUniversalPerks.HooksMod.require([
	"mod_msu >= 1.9.0",
	"mod_modern_hooks >= 0.4.10",
	"mod_dynamic_perks >= 0.5.0",
	"mod_reforged"
]);

::ReforgedUniversalPerks.HooksMod.queue([">mod_msu", ">mod_dynamic_perks", ">mod_reforged", ">mod_hardened"], function() {
	::ReforgedUniversalPerks.Mod <- ::MSU.Class.Mod(
		::ReforgedUniversalPerks.ID,
		::ReforgedUniversalPerks.Version,
		::ReforgedUniversalPerks.Name
	);

	::include("mod_reforged_universal_perks/config.nut");

	::Hooks.registerCSS("ui/mods/mod_reforged_universal_perks/screens/rup_universal_perks_screen.css");
	::Hooks.registerJS("ui/mods/mod_reforged_universal_perks/screens/rup_universal_perks_screen.js");

	::ReforgedUniversalPerks.UI.Screen <- ::new("scripts/ui/screens/rup_universal_perks_screen");
	::MSU.UI.registerConnection(::ReforgedUniversalPerks.UI.Screen);

	::ReforgedUniversalPerks.loadPersistentSelection();

	foreach (file in ::IO.enumerateFiles("mod_reforged_universal_perks/hooks"))
	{
		::include(file);
	}
});

::ReforgedUniversalPerks.HooksMod.queue([">mod_msu", ">mod_dynamic_perks", ">mod_reforged", ">mod_hardened"], function() {
	::ReforgedUniversalPerks.HooksMod.hookTree("scripts/scenarios/world/starting_scenario", function(q) {
		if (!q.contains("onBuildPerkTree"))
			return;

		q.onBuildPerkTree = @(__original) { function onBuildPerkTree( _perkTree )
		{
			if (::ReforgedUniversalPerks.IsProbingOrigin)
			{
				return __original(_perkTree);
			}

			local isOuter = (::ReforgedUniversalPerks.OriginBuildDepth == 0);
			::ReforgedUniversalPerks.OriginBuildDepth++;
			if (isOuter)
			{
				::ReforgedUniversalPerks.beginOriginBuildSuppression();
			}

			try
			{
				__original(_perkTree);
			}
			catch (_e)
			{
				::ReforgedUniversalPerks.OriginBuildDepth--;
				if (isOuter)
				{
					::ReforgedUniversalPerks.endOriginBuildSuppression();
				}
				throw _e;
			}

			::ReforgedUniversalPerks.OriginBuildDepth--;
			if (isOuter)
			{
				::ReforgedUniversalPerks.endOriginBuildSuppression();
			}
		}}.onBuildPerkTree;
	});
}, ::Hooks.QueueBucket.VeryLate);

::ReforgedUniversalPerks.HooksMod.queue([">mod_msu", ">mod_reforged", ">mod_hardened"], function() {
	::ReforgedUniversalPerks.wrapReforgedFirstWorldInit();
}, ::Hooks.QueueBucket.AfterHooks);
