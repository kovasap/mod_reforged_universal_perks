this.rup_universal_perks_screen <- ::inherit("scripts/mods/msu/ui_screen", {
	m = {
		ID = "ReforgedUniversalPerksScreen"
	},

	function create()
	{
	}

	function show( _data )
	{
		if (this.m.JSHandle == null)
		{
			return;
		}

		this.m.JSHandle.asyncCall("show", _data);
	}

	function hide()
	{
		if (this.m.JSHandle == null)
		{
			return;
		}

		this.m.JSHandle.asyncCall("hide", null);
	}

	function onSelectionChanged( _selection )
	{
		if (_selection != null)
		{
			if ("currentOriginID" in _selection)
			{
				::ReforgedUniversalPerks.LastSelectedOriginID = _selection.currentOriginID;
			}
			::ReforgedUniversalPerks.savePersistentSelection(_selection);
		}
	}

	function onOriginChanged( _originID )
	{
		::ReforgedUniversalPerks.LastSelectedOriginID = _originID;
	}
});
