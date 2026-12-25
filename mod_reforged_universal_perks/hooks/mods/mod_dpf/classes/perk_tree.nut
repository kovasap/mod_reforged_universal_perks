::ReforgedUniversalPerks.HooksMod.hook(::DynamicPerks.Class.PerkTree, function(q) {
	q.addPerk = @(__original) { function addPerk( _perkID, _tier = 1, _ignoreMaxWidth = false )
	{
		if (::ReforgedUniversalPerks.isOriginPerkSuppressed(_perkID))
			return;

		return __original(_perkID, _tier, _ignoreMaxWidth);
	}}.addPerk;

	q.removePerk = @(__original) { function removePerk( _perkID )
	{
		if (::ReforgedUniversalPerks.isOriginPerkSuppressed(_perkID))
			return;

		return __original(_perkID);
	}}.removePerk;

	q.addPerkGroup = @(__original) { function addPerkGroup( _perkGroupID )
	{
		if (::ReforgedUniversalPerks.isOriginPerkGroupSuppressed(_perkGroupID))
			return;

		return __original(_perkGroupID);
	}}.addPerkGroup;

	q.build = @(__original) { function build()
	{
		__original();

		if (::MSU.isNull(this.getActor()))
			return;

		::ReforgedUniversalPerks.applyToPerkTree(this);
	}}.build;
});
