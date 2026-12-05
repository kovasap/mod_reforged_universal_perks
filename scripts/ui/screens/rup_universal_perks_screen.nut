this.rup_universal_perks_screen <- ::inherit("scripts/mods/msu/ui_screen", {
	m = {
		ID = "ReforgedUniversalPerksScreen",
		OnPreviousPressedListener = null,
		OnStartPressedListener = null
	},

	function create()
	{
	}

	function setOnPreviousPressedListener( _listener )
	{
		this.m.OnPreviousPressedListener = _listener;
	}

	function setOnStartPressedListener( _listener )
	{
		this.m.OnStartPressedListener = _listener;
	}

	function clearEventListeners()
	{
		this.ui_screen.clearEventListeners();
		this.m.OnPreviousPressedListener = null;
		this.m.OnStartPressedListener = null;
	}

	function show( _data )
	{
		if (this.m.JSHandle == null)
		{
			throw ::MSU.Exception.NotConnected(this.m.ID);
		}

		if (this.isVisible() || this.isAnimating())
		{
			return;
		}

		this.m.Animating = true;
		this.m.JSHandle.asyncCall("show", _data);
	}

	function hide()
	{
		if (this.m.JSHandle == null)
		{
			return;
		}

		if (!this.isVisible() && !this.isAnimating())
		{
			return;
		}

		this.m.Animating = true;
		this.m.JSHandle.asyncCall("hide", null);
	}

	function onPreviousButtonPressed( _selection )
	{
		if (this.isAnimating())
		{
			return;
		}

		if (_selection != null)
		{
			::ReforgedUniversalPerks.savePersistentSelection(_selection);
		}

		if (this.m.OnPreviousPressedListener != null)
		{
			this.m.OnPreviousPressedListener();
		}
	}

	function onStartButtonPressed( _selection )
	{
		if (this.isAnimating())
		{
			return;
		}

		local normalized = ::ReforgedUniversalPerks.normalizeSelection(_selection);
		::ReforgedUniversalPerks.savePersistentSelection(normalized);
		::ReforgedUniversalPerks.PendingSelection = normalized;

		if (this.m.OnStartPressedListener != null)
		{
			this.m.OnStartPressedListener();
		}
	}

	function onSelectionChanged( _selection )
	{
		if (_selection != null)
		{
			::ReforgedUniversalPerks.savePersistentSelection(_selection);
		}
	}
});
