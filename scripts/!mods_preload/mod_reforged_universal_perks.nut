::ReforgedUniversalPerks <- {
	ID = "mod_reforged_universal_perks",
	Name = "Reforged Universal Perks",
	Version = "1.0.0",
	UI = {},
	LastSelection = {
		Perks = [],
		PerkGroups = []
	},
	PerkTierCache = null,
	NestedTooltipsInitialized = false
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
