::ReforgedUniversalPerks.HooksMod.hook(::DynamicPerks.Class.PerkTree, function(q) {
	q.build = @(__original) { function build()
	{
		__original();

		if (::MSU.isNull(this.getActor()))
			return;

		::ReforgedUniversalPerks.applyToPerkTree(this);
	}}.build;
});
