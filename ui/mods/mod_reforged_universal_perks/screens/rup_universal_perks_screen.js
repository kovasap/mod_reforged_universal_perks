"use strict";

var ReforgedUniversalPerksScreen = function ()
{
	MSUUIScreen.call(this);
	this.mID = "ReforgedUniversalPerksScreen";
	this.mIsVisible = false;
	this.mNewCampaignMenuActive = false;

	this.mPanelContainer = null;
	this.mSearchInput = null;
	this.mSearchClearButton = null;
	this.mFilterAllButton = null;
	this.mFilterGroupsButton = null;
	this.mFilterPerksButton = null;
	this.mResultsCountLabel = null;
	this.mResultsListContainer = null;
	this.mResultsScrollContainer = null;

	this.mSelectedTitleLabel = null;
	this.mClearAllButton = null;
	this.mResetOriginButton = null;
	this.mSelectedListContainer = null;
	this.mSelectedScrollContainer = null;

	// Catalog & state
	this.mAllItems = [];
	this.mItemLookup = {};
	this.mSelectedItems = [];
	this.mOriginPerks = {};
	this.mOriginSuppressed = {};
	this.mCurrentOriginID = null;
	this.mFilterMode = 'all';
	this.mSearchQuery = '';
	this.mCurrentResults = [];

	// NewCampaignMenuModule integration
	this.mWatchedOriginPanel = null;
	this.mOriginObserver = null;
	this.mButtonsBound = false;
	this.mMainMenuHooked = false;
	this.mNewCampaignHooked = false;
	this.mWindowResizeBound = false;

	// Extra hover delay (ms) before showing item tooltips in this panel
	this.mTooltipExtraDelayMs = 1000;
	this.mTooltipDelayTimer = null;
};

ReforgedUniversalPerksScreen.prototype = Object.create(MSUUIScreen.prototype);
Object.defineProperty(ReforgedUniversalPerksScreen.prototype, 'constructor', {
	value: ReforgedUniversalPerksScreen,
	enumerable: false,
	writable: true
});

ReforgedUniversalPerksScreen.prototype.createDIV = function (_parentDiv)
{
	var self = this;

	this.mContainer = $('<div class="rup-universal-perks-screen display-none opacity-none"/>');
	var tooltipScreen = _parentDiv.children('.tooltip-screen:first');
	if (tooltipScreen.length > 0)
	{
		this.mContainer.insertBefore(tooltipScreen);
	}
	else
	{
		_parentDiv.append(this.mContainer);
	}

	this.mPanelContainer = $('<div class="rup-panel-container ui-control"/>');
	this.mContainer.append(this.mPanelContainer);

	// Header
	var header = $('<div class="rup-header"/>');
	this.mPanelContainer.append(header);
	header.append($('<div class="rup-header-title title-font-very-big font-bold font-bottom-shadow font-color-title">Universal Perks</div>'));
	header.append($('<div class="rup-header-subtitle text-font-small font-style-italic font-bottom-shadow font-color-subtitle">Select perks that will be available for every brother to unlock regardless of what perk groups they roll.</div>'));

	// Body
	var body = $('<div class="rup-body"/>');
	this.mPanelContainer.append(body);

	// Top section: Search & Add
	var searchSection = $('<div class="rup-section rup-search-section"/>');
	body.append(searchSection);

	var searchHeader = $('<div class="rup-section-header"/>');
	searchSection.append(searchHeader);
	searchHeader.append($('<div class="rup-section-title title-font-normal font-color-title">Add Perks or Perk Groups</div>'));

	var searchBoxWrapper = $('<div class="rup-search-box-wrapper"/>');
	searchSection.append(searchBoxWrapper);

	this.mSearchInput = $('<input type="text" class="rup-search-input text-font-normal font-color-brother-name" placeholder="Search perks or groups..."/>');
	searchBoxWrapper.append(this.mSearchInput);

	this.mSearchClearButton = $('<div class="rup-search-clear-btn text-font-normal display-none">X</div>');
	searchBoxWrapper.append(this.mSearchClearButton);

	this.mSearchInput.on('input keyup', function ()
	{
		var raw = $(this).val();
		var cleaned = raw.replace(/[\u0127]/g, '');
		if (cleaned !== raw)
		{
			$(this).val(cleaned);
		}
		self.setSearchQuery(cleaned);
	});

	this.mSearchInput.on('keydown', function (_event)
	{
		var code = _event.which || _event.keyCode;
		if (code === KeyConstants.Return || code === KeyConstants.Enter)
		{
			_event.preventDefault();
			self.addTopMatchingResult();
		}
	});

	this.mSearchClearButton.on('click', function ()
	{
		self.mSearchInput.val('');
		self.setSearchQuery('');
		self.mSearchInput.focus();
	});

	// Filter bar
	var filterBar = $('<div class="rup-filter-bar"/>');
	searchSection.append(filterBar);

	this.mFilterAllButton = $('<div class="rup-filter-pill is-active text-font-small">All</div>');
	this.mFilterGroupsButton = $('<div class="rup-filter-pill text-font-small">Groups</div>');
	this.mFilterPerksButton = $('<div class="rup-filter-pill text-font-small">Perks</div>');
	filterBar.append(this.mFilterAllButton);
	filterBar.append(this.mFilterGroupsButton);
	filterBar.append(this.mFilterPerksButton);

	this.mResultsCountLabel = $('<div class="rup-results-count text-font-small font-color-description"/>');
	filterBar.append(this.mResultsCountLabel);

	this.mFilterAllButton.on('click', function () { self.setFilterMode('all'); });
	this.mFilterGroupsButton.on('click', function () { self.setFilterMode('group'); });
	this.mFilterPerksButton.on('click', function () { self.setFilterMode('perk'); });

	// Search results list
	var resultsListLayout = $('<div class="rup-list-layout rup-results-list-layout"/>');
	searchSection.append(resultsListLayout);
	this.mResultsListContainer = resultsListLayout.createList(2, null, false);
	this.mResultsScrollContainer = this.mResultsListContainer.findListScrollContainer();

	// Bottom section: Selected list
	var selectedSection = $('<div class="rup-section rup-selected-section"/>');
	body.append(selectedSection);

	var selectedHeader = $('<div class="rup-section-header"/>');
	selectedSection.append(selectedHeader);

	this.mSelectedTitleLabel = $('<div class="rup-section-title title-font-normal font-color-title">Selected (0)</div>');
	selectedHeader.append(this.mSelectedTitleLabel);

	this.mClearAllButton = $('<div class="rup-clear-all-btn text-font-small display-none">Clear All</div>');
	selectedHeader.append(this.mClearAllButton);

	this.mResetOriginButton = $('<div class="rup-reset-origin-btn text-font-small display-none">Reset Origin</div>');
	selectedHeader.append(this.mResetOriginButton);

	this.mClearAllButton.on('click', function ()
	{
		self.clearAllSelected();
	});

	this.mResetOriginButton.on('click', function ()
	{
		self.restoreOriginDefaults();
	});

	var selectedListLayout = $('<div class="rup-list-layout rup-selected-list-layout"/>');
	selectedSection.append(selectedListLayout);
	this.mSelectedListContainer = selectedListLayout.createList(2, null, false);
	this.mSelectedScrollContainer = this.mSelectedListContainer.findListScrollContainer();

	if (!this.mWindowResizeBound)
	{
		this.mWindowResizeBound = true;
		$(window).on('resize.rup', function ()
		{
			if (self.mIsVisible)
			{
				self.updatePosition();
			}
		});
	}

	this.installMainMenuHooks();
	this.mIsVisible = false;
};

ReforgedUniversalPerksScreen.prototype.destroyDIV = function ()
{
	this.clearTooltipDelayTimer();
	this.resetNewCampaignShift();

	if (this.mOriginObserver !== null)
	{
		this.mOriginObserver.disconnect();
		this.mOriginObserver = null;
	}
	this.mWatchedOriginPanel = null;

	$(window).off('resize.rup');
	this.mWindowResizeBound = false;

	this.unbindDynamicTooltips(this.mResultsScrollContainer);
	this.unbindDynamicTooltips(this.mSelectedScrollContainer);

	if (this.mResultsListContainer !== null)
	{
		this.mResultsListContainer.destroyList();
		this.mResultsListContainer = null;
	}
	this.mResultsScrollContainer = null;

	if (this.mSelectedListContainer !== null)
	{
		this.mSelectedListContainer.destroyList();
		this.mSelectedListContainer = null;
	}
	this.mSelectedScrollContainer = null;

	if (this.mContainer !== null)
	{
		this.mContainer.empty();
		this.mContainer.remove();
		this.mContainer = null;
	}

	this.mPanelContainer = null;
	this.mSearchInput = null;
	this.mSearchClearButton = null;
	this.mFilterAllButton = null;
	this.mFilterGroupsButton = null;
	this.mFilterPerksButton = null;
	this.mResultsCountLabel = null;
	this.mSelectedTitleLabel = null;
	this.mClearAllButton = null;
	this.mResetOriginButton = null;
};

ReforgedUniversalPerksScreen.prototype.getNewCampaignModule = function ()
{
	if (typeof Screens === 'undefined' || Screens === null || !Screens.MainMenuScreen)
	{
		return null;
	}
	return Screens.MainMenuScreen.getModule('NewCampaignModule');
};

ReforgedUniversalPerksScreen.prototype.getOriginSelectionPanel = function (_ncModule)
{
	if (_ncModule === null || _ncModule === undefined)
	{
		return null;
	}
	return _ncModule.mOriginSelectionPanel || _ncModule.mFirstPanel || null;
};

ReforgedUniversalPerksScreen.prototype.isOriginPanelVisible = function ()
{
	var ncModule = this.getNewCampaignModule();
	var originPanel = this.getOriginSelectionPanel(ncModule);
	if (originPanel === null)
	{
		return true;
	}
	return !originPanel.hasClass('display-none') && originPanel.css('display') !== 'none';
};

ReforgedUniversalPerksScreen.prototype.installMainMenuHooks = function ()
{
	if (this.mMainMenuHooked || typeof MainMenuScreen === 'undefined')
	{
		return;
	}
	this.mMainMenuHooked = true;

	var self = this;

	if (MainMenuScreen.prototype.showNewCampaignModule)
	{
		var origShowNCModule = MainMenuScreen.prototype.showNewCampaignModule;
		MainMenuScreen.prototype.showNewCampaignModule = function ()
		{
			origShowNCModule.call(this);
			self.mNewCampaignMenuActive = true;
			self.ensureNewCampaignWatchers();
			self.syncPanelVisibility();
		};
	}

	if (MainMenuScreen.prototype.hideNewCampaignModule)
	{
		var origHideNCModule = MainMenuScreen.prototype.hideNewCampaignModule;
		MainMenuScreen.prototype.hideNewCampaignModule = function ()
		{
			self.mNewCampaignMenuActive = false;
			self.setPanelVisible(false);
			origHideNCModule.call(this);
		};
	}

	this.installNewCampaignHooks();
};

ReforgedUniversalPerksScreen.prototype.installNewCampaignHooks = function ()
{
	if (this.mNewCampaignHooked || typeof NewCampaignMenuModule === 'undefined')
	{
		return;
	}
	this.mNewCampaignHooked = true;

	var self = this;

	if (NewCampaignMenuModule.prototype.updateStartingScenarioDescription)
	{
		var origUpdateDesc = NewCampaignMenuModule.prototype.updateStartingScenarioDescription;
		NewCampaignMenuModule.prototype.updateStartingScenarioDescription = function ()
		{
			origUpdateDesc.apply(this, arguments);
			self.syncCurrentOriginFromModule();
		};
	}

	if (NewCampaignMenuModule.prototype.setStartingScenarios)
	{
		var origSetScenarios = NewCampaignMenuModule.prototype.setStartingScenarios;
		NewCampaignMenuModule.prototype.setStartingScenarios = function ()
		{
			origSetScenarios.apply(this, arguments);
			self.syncCurrentOriginFromModule();
		};
	}
};

ReforgedUniversalPerksScreen.prototype.getCurrentOriginIDFromModule = function ()
{
	var ncModule = this.getNewCampaignModule();
	if (ncModule === null || ncModule === undefined)
	{
		return null;
	}

	if (jQuery.isArray(ncModule.mScenarios) && ncModule.mSelectedScenario !== undefined && ncModule.mSelectedScenario !== null)
	{
		var idx = ncModule.mSelectedScenario;
		if (idx >= 0 && idx < ncModule.mScenarios.length && ncModule.mScenarios[idx] && ncModule.mScenarios[idx].ID)
		{
			return ncModule.mScenarios[idx].ID;
		}
	}

	return null;
};

ReforgedUniversalPerksScreen.prototype.syncCurrentOriginFromModule = function ()
{
	var originID = this.getCurrentOriginIDFromModule();
	if (originID !== this.mCurrentOriginID)
	{
		this.mCurrentOriginID = originID;
		this.notifyBackendOriginChanged();
		if (this.mAllItems.length > 0)
		{
			this.renderSelectedList();
			this.renderResultsList();
		}
	}
};

ReforgedUniversalPerksScreen.prototype.ensureNewCampaignWatchers = function ()
{
	var self = this;
	var ncModule = this.getNewCampaignModule();
	if (ncModule === null)
	{
		return;
	}

	var originPanel = this.getOriginSelectionPanel(ncModule);
	if (originPanel !== null && originPanel.length > 0 && this.mWatchedOriginPanel !== originPanel[0])
	{
		if (this.mOriginObserver !== null)
		{
			this.mOriginObserver.disconnect();
			this.mOriginObserver = null;
		}

		this.mWatchedOriginPanel = originPanel[0];

		var ObserverCtor = window.MutationObserver || window.WebKitMutationObserver;
		if (typeof ObserverCtor === 'function')
		{
			this.mOriginObserver = new ObserverCtor(function ()
			{
				self.syncPanelVisibility();
			});
			this.mOriginObserver.observe(originPanel[0], {
				attributes: true,
				attributeFilter: ['class', 'style']
			});
		}
	}

	if (!this.mButtonsBound && ncModule.mContainer && ncModule.mContainer.length > 0)
	{
		ncModule.mContainer.on('click.rup', '.footer', function ()
		{
			setTimeout(function ()
			{
				self.syncPanelVisibility();
			}, 0);
		});
		ncModule.mContainer.on('ifChecked.rup', 'input[name="scenario"]', function ()
		{
			setTimeout(function ()
			{
				self.syncCurrentOriginFromModule();
			}, 0);
		});
		this.mButtonsBound = true;
	}
};

ReforgedUniversalPerksScreen.prototype.resetNewCampaignShift = function ()
{
	var ncModule = this.getNewCampaignModule();
	if (ncModule !== null && ncModule.mContainer !== null && ncModule.mContainer !== undefined)
	{
		ncModule.mContainer.css({
			'-webkit-transform': '',
			'transform': ''
		});
	}
};

ReforgedUniversalPerksScreen.prototype.updatePosition = function ()
{
	if (this.mContainer === null || this.mPanelContainer === null)
	{
		return;
	}

	var ncModule = this.getNewCampaignModule();
	if (ncModule === null || ncModule.mContainer === null || ncModule.mContainer === undefined)
	{
		return;
	}

	var viewportWidth = this.mContainer.width() || $(window).width();
	var panelWidth = this.mPanelContainer.outerWidth();
	var ncWidth = ncModule.mContainer.outerWidth() || Math.round(panelWidth * (80 / 38));

	if (!viewportWidth || !ncWidth || !panelWidth)
	{
		return;
	}

	var gap = Math.max(10, Math.round(ncWidth * 0.02));
	var margin = Math.max(10, Math.round(ncWidth * 0.02));

	var centeredNcLeft = (viewportWidth - ncWidth) * 0.5;
	var idealPanelLeft = centeredNcLeft + ncWidth + gap;
	var panelLeft;

	if (idealPanelLeft + panelWidth <= viewportWidth - margin)
	{
		this.resetNewCampaignShift();
		panelLeft = Math.round(idealPanelLeft);
	}
	else
	{
		var totalWidth = ncWidth + gap + panelWidth;
		var targetNcLeft = Math.max(margin, Math.round((viewportWidth - totalWidth) * 0.5));
		var shiftX = Math.round(centeredNcLeft - targetNcLeft);

		ncModule.mContainer.css({
			'-webkit-transform': 'translateX(' + (-shiftX) + 'px)',
			'transform': 'translateX(' + (-shiftX) + 'px)'
		});

		panelLeft = Math.min(
			Math.round(targetNcLeft + ncWidth + gap),
			Math.max(margin, Math.round(viewportWidth - panelWidth - margin))
		);
	}

	this.mPanelContainer.css({ 'left': panelLeft + 'px' });
};

ReforgedUniversalPerksScreen.prototype.syncPanelVisibility = function ()
{
	var shouldShow = this.mNewCampaignMenuActive && this.isOriginPanelVisible();
	this.setPanelVisible(shouldShow);
};

ReforgedUniversalPerksScreen.prototype.setPanelVisible = function (_visible)
{
	var self = this;

	if (_visible)
	{
		if (this.mIsVisible)
		{
			this.updatePosition();
			return;
		}

		this.mIsVisible = true;
		this.mContainer.removeClass('display-none opacity-none').addClass('display-block');
		this.updatePosition();
		setTimeout(function ()
		{
			if (self.mIsVisible)
			{
				self.updatePosition();
			}
		}, 50);

		this.mContainer.css({ 'opacity': 0 });
		this.mContainer.velocity("finish", true).velocity({ opacity: 1 }, {
			duration: Constants.SCREEN_SLIDE_IN_OUT_DELAY,
			easing: 'swing',
			begin: function ()
			{
				self.notifyBackendOnAnimating();
			},
			complete: function ()
			{
				$(this).css({ 'opacity': '' });
				self.updatePosition();
				if (self.mResultsListContainer !== null)
				{
					self.mResultsListContainer.trigger('update', true);
				}
				if (self.mSelectedListContainer !== null)
				{
					self.mSelectedListContainer.trigger('update', true);
				}
				self.notifyBackendOnShown();
			}
		});
		this.onShow();
	}
	else
	{
		if (!this.mIsVisible && this.mContainer.hasClass('display-none'))
		{
			this.resetNewCampaignShift();
			return;
		}

		this.mIsVisible = false;
		this.clearTooltipDelayTimer();
		if (this.mSearchInput !== null)
		{
			this.mSearchInput.blur();
		}
		this.resetNewCampaignShift();

		this.mContainer.velocity("finish", true).velocity({ opacity: 0 }, {
			duration: Constants.SCREEN_FADE_IN_OUT_DELAY,
			easing: 'swing',
			begin: function ()
			{
				self.notifyBackendOnAnimating();
			},
			complete: function ()
			{
				$(this).removeClass('display-block').addClass('display-none');
				self.notifyBackendOnHidden();
			}
		});
		this.onHide();
	}
};

ReforgedUniversalPerksScreen.prototype.clearTooltipDelayTimer = function ()
{
	if (this.mTooltipDelayTimer !== null)
	{
		clearTimeout(this.mTooltipDelayTimer);
		this.mTooltipDelayTimer = null;
	}
};

ReforgedUniversalPerksScreen.prototype.unbindDynamicTooltips = function (_container)
{
	this.clearTooltipDelayTimer();

	if (_container === null || _container === undefined)
	{
		return;
	}

	_container.find('[data-rup-tooltip="1"]').each(function ()
	{
		var $el = $(this);
		$el.off('.rup-tooltip');
		$el.unbindTooltip();
	});
};

ReforgedUniversalPerksScreen.prototype.bindItemTooltip = function (_element, _item)
{
	var self = this;
	_element.attr('data-rup-tooltip', '1');
	if (_item.type === 'group')
	{
		_element.bindTooltip({
			contentType: 'msu-generic',
			modId: DynamicPerks.ID,
			elementId: 'PerkGroup+' + _item.id
		});
	}
	else
	{
		_element.bindTooltip({
			contentType: 'ui-perk',
			entityId: null,
			perkId: _item.id
		});
	}

	if (typeof MSU !== 'undefined' && MSU.NestedTooltip && MSU.NestedTooltip.Events)
	{
		_element.off('mouseenter.msu-tooltip');
		_element.on('mouseenter.msu-tooltip', function (_event)
		{
			self.clearTooltipDelayTimer();

			// If this row's tooltip is already open (e.g. returning from a locked tooltip), keep it alive immediately.
			if (_element.data('msu-nested') !== undefined)
			{
				MSU.NestedTooltip.Events.onSourceEnter(_event);
				return;
			}

			MSU.NestedTooltip.Events.cancelTimer('SHOW');
			self.mTooltipDelayTimer = setTimeout(function ()
			{
				self.mTooltipDelayTimer = null;
				if (!self.mIsVisible || !_element.is(':visible'))
				{
					return;
				}
				if (!MSU.NestedTooltip.Events.isActuallyHovered(_element))
				{
					return;
				}
				MSU.NestedTooltip.Events.onSourceEnter({ currentTarget: _element[0] });
			}, self.mTooltipExtraDelayMs);
		});

		_element.on('mouseleave.rup-tooltip', function ()
		{
			self.clearTooltipDelayTimer();
		});
	}
};

ReforgedUniversalPerksScreen.prototype.loadFromData = function (_data)
{
	this.mAllItems = [];
	this.mItemLookup = {};
	this.mSelectedItems = [];
	this.mOriginPerks = {};
	this.mOriginSuppressed = {};

	if (_data === null || _data === undefined)
	{
		return;
	}

	var i, entry, item, key;

	if (jQuery.isArray(_data.perkGroups))
	{
		for (i = 0; i < _data.perkGroups.length; ++i)
		{
			entry = _data.perkGroups[i];
			var metaParts = ['Perk Group'];
			if (entry.category && entry.category !== '')
			{
				metaParts.push(entry.category);
			}
			if (entry.perkCount !== undefined && entry.perkCount !== null)
			{
				metaParts.push(entry.perkCount + (entry.perkCount === 1 ? ' perk' : ' perks'));
			}

			item = {
				type: 'group',
				id: entry.id,
				name: entry.name,
				nameLower: entry.name.toLowerCase(),
				searchText: (entry.name + ' ' + (entry.category || '') + ' group').toLowerCase(),
				icon: entry.icon || '',
				meta: metaParts.join(' - '),
				category: entry.category || ''
			};
			key = 'group:' + item.id;
			this.mAllItems.push(item);
			this.mItemLookup[key] = item;
		}
	}

	if (jQuery.isArray(_data.perks))
	{
		for (i = 0; i < _data.perks.length; ++i)
		{
			entry = _data.perks[i];
			var groupStr = jQuery.isArray(entry.groups) ? entry.groups.join(', ') : '';
			var isLoose = entry.isLoose === true || groupStr === '';
			var perkMeta = (isLoose ? 'Loose Perk - Tier ' : 'Perk - Tier ') + entry.tier;
			if (groupStr !== '')
			{
				perkMeta += ' (' + groupStr + ')';
			}

			item = {
				type: 'perk',
				id: entry.id,
				name: entry.name,
				nameLower: entry.name.toLowerCase(),
				searchText: (entry.name + ' ' + groupStr + ' tier ' + entry.tier + (isLoose ? ' loose perk' : ' perk')).toLowerCase(),
				icon: entry.icon || '',
				meta: perkMeta,
				tier: entry.tier
			};
			key = 'perk:' + item.id;
			this.mAllItems.push(item);
			this.mItemLookup[key] = item;
		}
	}

	if (_data.originPerks !== undefined && _data.originPerks !== null)
	{
		for (var originID in _data.originPerks)
		{
			if (!_data.originPerks.hasOwnProperty(originID))
			{
				continue;
			}
			var oEntry = _data.originPerks[originID];
			var oGroups = [];
			var oPerks = [];
			if (oEntry && jQuery.isArray(oEntry.perkGroups))
			{
				for (i = 0; i < oEntry.perkGroups.length; ++i)
				{
					if (('group:' + oEntry.perkGroups[i]) in this.mItemLookup)
					{
						oGroups.push(oEntry.perkGroups[i]);
					}
				}
			}
			if (oEntry && jQuery.isArray(oEntry.perks))
			{
				for (i = 0; i < oEntry.perks.length; ++i)
				{
					if (('perk:' + oEntry.perks[i]) in this.mItemLookup)
					{
						oPerks.push(oEntry.perks[i]);
					}
				}
			}
			if (oGroups.length > 0 || oPerks.length > 0)
			{
				this.mOriginPerks[originID] = {
					perkGroups: oGroups,
					perks: oPerks
				};
			}
		}
	}

	if (_data.selected !== undefined && _data.selected !== null)
	{
		if (jQuery.isArray(_data.selected.perkGroups))
		{
			for (i = 0; i < _data.selected.perkGroups.length; ++i)
			{
				var pgID = _data.selected.perkGroups[i];
				if (('group:' + pgID) in this.mItemLookup)
				{
					this.mSelectedItems.push({ type: 'group', id: pgID });
				}
			}
		}

		if (jQuery.isArray(_data.selected.perks))
		{
			for (i = 0; i < _data.selected.perks.length; ++i)
			{
				var perkID = _data.selected.perks[i];
				if (('perk:' + perkID) in this.mItemLookup)
				{
					this.mSelectedItems.push({ type: 'perk', id: perkID });
				}
			}
		}

		if (_data.selected.originSuppressed !== undefined && _data.selected.originSuppressed !== null)
		{
			for (var supOriginID in _data.selected.originSuppressed)
			{
				if (!_data.selected.originSuppressed.hasOwnProperty(supOriginID))
				{
					continue;
				}
				var supEntry = _data.selected.originSuppressed[supOriginID];
				var sGroups = [];
				var sPerks = [];
				if (supEntry && jQuery.isArray(supEntry.perkGroups))
				{
					for (i = 0; i < supEntry.perkGroups.length; ++i)
					{
						sGroups.push(supEntry.perkGroups[i]);
					}
				}
				if (supEntry && jQuery.isArray(supEntry.perks))
				{
					for (i = 0; i < supEntry.perks.length; ++i)
					{
						sPerks.push(supEntry.perks[i]);
					}
				}
				if (sGroups.length > 0 || sPerks.length > 0)
				{
					this.mOriginSuppressed[supOriginID] = {
						perkGroups: sGroups,
						perks: sPerks
					};
				}
			}
		}
	}

	this.mCurrentOriginID = this.getCurrentOriginIDFromModule();

	this.mSearchQuery = '';
	if (this.mSearchInput !== null)
	{
		this.mSearchInput.val('');
	}
	if (this.mSearchClearButton !== null)
	{
		this.mSearchClearButton.addClass('display-none');
	}
	this.setFilterMode('all', true);
	this.renderSelectedList();
	this.renderResultsList();
};

ReforgedUniversalPerksScreen.prototype.getOriginDefaults = function (_originID)
{
	if (_originID && (_originID in this.mOriginPerks))
	{
		return this.mOriginPerks[_originID];
	}
	return null;
};

ReforgedUniversalPerksScreen.prototype.isOriginDefaultItem = function (_originID, _type, _id)
{
	var defaults = this.getOriginDefaults(_originID);
	if (defaults === null)
	{
		return false;
	}
	var list = _type === 'group' ? defaults.perkGroups : defaults.perks;
	return list.indexOf(_id) !== -1;
};

ReforgedUniversalPerksScreen.prototype.isOriginItemSuppressed = function (_originID, _type, _id)
{
	if (!_originID || !(_originID in this.mOriginSuppressed))
	{
		return false;
	}
	var sup = this.mOriginSuppressed[_originID];
	var list = _type === 'group' ? sup.perkGroups : sup.perks;
	return list.indexOf(_id) !== -1;
};

ReforgedUniversalPerksScreen.prototype.setOriginItemSuppressed = function (_originID, _type, _id, _suppressed)
{
	if (!_originID || !this.isOriginDefaultItem(_originID, _type, _id))
	{
		return;
	}

	if (!(_originID in this.mOriginSuppressed))
	{
		if (!_suppressed)
		{
			return;
		}
		this.mOriginSuppressed[_originID] = { perkGroups: [], perks: [] };
	}

	var sup = this.mOriginSuppressed[_originID];
	var list = _type === 'group' ? sup.perkGroups : sup.perks;
	var idx = list.indexOf(_id);

	if (_suppressed && idx === -1)
	{
		list.push(_id);
	}
	else if (!_suppressed && idx !== -1)
	{
		list.splice(idx, 1);
	}

	if (sup.perkGroups.length === 0 && sup.perks.length === 0)
	{
		delete this.mOriginSuppressed[_originID];
	}
};

ReforgedUniversalPerksScreen.prototype.hasSuppressedOriginItems = function (_originID)
{
	if (!_originID || !(_originID in this.mOriginSuppressed))
	{
		return false;
	}
	var sup = this.mOriginSuppressed[_originID];
	return sup.perkGroups.length > 0 || sup.perks.length > 0;
};

ReforgedUniversalPerksScreen.prototype.getEffectiveSelectedItems = function ()
{
	var result = [];
	var seen = {};
	var i, id, key;

	var defaults = this.getOriginDefaults(this.mCurrentOriginID);
	if (defaults !== null)
	{
		for (i = 0; i < defaults.perkGroups.length; ++i)
		{
			id = defaults.perkGroups[i];
			if (!this.isOriginItemSuppressed(this.mCurrentOriginID, 'group', id))
			{
				key = 'group:' + id;
				seen[key] = true;
				result.push({ type: 'group', id: id, fromOrigin: true });
			}
		}

		for (i = 0; i < defaults.perks.length; ++i)
		{
			id = defaults.perks[i];
			if (!this.isOriginItemSuppressed(this.mCurrentOriginID, 'perk', id))
			{
				key = 'perk:' + id;
				seen[key] = true;
				result.push({ type: 'perk', id: id, fromOrigin: true });
			}
		}
	}

	for (i = 0; i < this.mSelectedItems.length; ++i)
	{
		var ref = this.mSelectedItems[i];
		key = ref.type + ':' + ref.id;
		if (!(key in seen))
		{
			seen[key] = true;
			result.push({ type: ref.type, id: ref.id, fromOrigin: false });
		}
	}

	return result;
};

ReforgedUniversalPerksScreen.prototype.isItemUserSelected = function (_type, _id)
{
	for (var i = 0; i < this.mSelectedItems.length; ++i)
	{
		if (this.mSelectedItems[i].type === _type && this.mSelectedItems[i].id === _id)
		{
			return true;
		}
	}
	return false;
};

ReforgedUniversalPerksScreen.prototype.isItemSelected = function (_type, _id)
{
	if (this.isOriginDefaultItem(this.mCurrentOriginID, _type, _id) && !this.isOriginItemSuppressed(this.mCurrentOriginID, _type, _id))
	{
		return true;
	}
	return this.isItemUserSelected(_type, _id);
};

ReforgedUniversalPerksScreen.prototype.addSelectedItem = function (_type, _id)
{
	var key = _type + ':' + _id;
	if (!(key in this.mItemLookup))
	{
		return false;
	}

	if (this.isItemSelected(_type, _id))
	{
		return false;
	}

	// Re-adding a removed origin default restores it for this origin rather than polluting the global list.
	if (this.isOriginDefaultItem(this.mCurrentOriginID, _type, _id) && this.isOriginItemSuppressed(this.mCurrentOriginID, _type, _id))
	{
		this.setOriginItemSuppressed(this.mCurrentOriginID, _type, _id, false);
	}
	else if (!this.isItemUserSelected(_type, _id))
	{
		this.mSelectedItems.push({ type: _type, id: _id });
	}

	this.renderSelectedList();
	this.renderResultsList();
	this.notifyBackendSelectionChanged();
	return true;
};

ReforgedUniversalPerksScreen.prototype.removeSelectedItem = function (_type, _id)
{
	var changed = false;

	if (this.isOriginDefaultItem(this.mCurrentOriginID, _type, _id) && !this.isOriginItemSuppressed(this.mCurrentOriginID, _type, _id))
	{
		this.setOriginItemSuppressed(this.mCurrentOriginID, _type, _id, true);
		changed = true;
	}

	for (var i = 0; i < this.mSelectedItems.length; ++i)
	{
		if (this.mSelectedItems[i].type === _type && this.mSelectedItems[i].id === _id)
		{
			this.mSelectedItems.splice(i, 1);
			changed = true;
			break;
		}
	}

	if (changed)
	{
		this.renderSelectedList();
		this.renderResultsList();
		this.notifyBackendSelectionChanged();
	}
	return changed;
};

ReforgedUniversalPerksScreen.prototype.restoreOriginDefaults = function ()
{
	if (!this.hasSuppressedOriginItems(this.mCurrentOriginID))
	{
		return;
	}

	delete this.mOriginSuppressed[this.mCurrentOriginID];
	this.renderSelectedList();
	this.renderResultsList();
	this.notifyBackendSelectionChanged();
};

ReforgedUniversalPerksScreen.prototype.clearAllSelected = function ()
{
	var effective = this.getEffectiveSelectedItems();
	if (effective.length === 0)
	{
		return;
	}

	this.mSelectedItems = [];

	var defaults = this.getOriginDefaults(this.mCurrentOriginID);
	if (defaults !== null)
	{
		var i;
		for (i = 0; i < defaults.perkGroups.length; ++i)
		{
			this.setOriginItemSuppressed(this.mCurrentOriginID, 'group', defaults.perkGroups[i], true);
		}
		for (i = 0; i < defaults.perks.length; ++i)
		{
			this.setOriginItemSuppressed(this.mCurrentOriginID, 'perk', defaults.perks[i], true);
		}
	}

	this.renderSelectedList();
	this.renderResultsList();
	this.notifyBackendSelectionChanged();
};

ReforgedUniversalPerksScreen.prototype.setSearchQuery = function (_query)
{
	var normalized = (_query || '').replace(/^\s+|\s+$/g, '');
	if (this.mSearchClearButton !== null)
	{
		if ((_query || '').length > 0)
		{
			this.mSearchClearButton.removeClass('display-none');
		}
		else
		{
			this.mSearchClearButton.addClass('display-none');
		}
	}

	if (this.mSearchQuery === normalized)
	{
		return;
	}

	this.mSearchQuery = normalized;
	this.renderResultsList();
};

ReforgedUniversalPerksScreen.prototype.setFilterMode = function (_mode, _skipRender)
{
	this.mFilterMode = _mode;

	this.mFilterAllButton.toggleClass('is-active', _mode === 'all');
	this.mFilterGroupsButton.toggleClass('is-active', _mode === 'group');
	this.mFilterPerksButton.toggleClass('is-active', _mode === 'perk');

	if (_skipRender !== true)
	{
		this.renderResultsList();
	}
};

ReforgedUniversalPerksScreen.prototype.getFilteredItems = function ()
{
	var query = this.mSearchQuery.toLowerCase();
	var tokens = query === '' ? [] : query.split(/\s+/);
	var results = [];
	var i, j, item, score, matchedAll;

	for (i = 0; i < this.mAllItems.length; ++i)
	{
		item = this.mAllItems[i];
		if (this.mFilterMode !== 'all' && item.type !== this.mFilterMode)
		{
			continue;
		}

		if (tokens.length === 0)
		{
			results.push({ item: item, score: item.type === 'group' ? 0 : 1 });
			continue;
		}

		matchedAll = true;
		for (j = 0; j < tokens.length; ++j)
		{
			if (item.searchText.indexOf(tokens[j]) === -1)
			{
				matchedAll = false;
				break;
			}
		}

		if (!matchedAll)
		{
			continue;
		}

		if (item.nameLower === query)
		{
			score = 0;
		}
		else if (item.nameLower.indexOf(query) === 0)
		{
			score = 1;
		}
		else if (item.nameLower.indexOf(query) !== -1)
		{
			score = 2;
		}
		else
		{
			score = 3;
		}

		results.push({ item: item, score: score });
	}

	results.sort(function (_a, _b)
	{
		if (_a.score !== _b.score)
		{
			return _a.score - _b.score;
		}
		if (_a.item.nameLower < _b.item.nameLower) return -1;
		if (_a.item.nameLower > _b.item.nameLower) return 1;
		if (_a.item.type !== _b.item.type)
		{
			return _a.item.type === 'group' ? -1 : 1;
		}
		return 0;
	});

	var out = [];
	for (i = 0; i < results.length; ++i)
	{
		out.push(results[i].item);
	}
	return out;
};

ReforgedUniversalPerksScreen.prototype.addTopMatchingResult = function ()
{
	for (var i = 0; i < this.mCurrentResults.length; ++i)
	{
		var item = this.mCurrentResults[i];
		if (!this.isItemSelected(item.type, item.id))
		{
			this.addSelectedItem(item.type, item.id);
			if (this.mSearchInput !== null)
			{
				this.mSearchInput.val('');
				this.setSearchQuery('');
				this.mSearchInput.focus();
			}
			return;
		}
	}
};

ReforgedUniversalPerksScreen.prototype.renderResultsList = function ()
{
	var self = this;

	this.unbindDynamicTooltips(this.mResultsScrollContainer);
	this.mResultsScrollContainer.empty();

	this.mCurrentResults = this.getFilteredItems();

	this.mResultsCountLabel.text(this.mCurrentResults.length + (this.mCurrentResults.length === 1 ? ' match' : ' matches'));

	if (this.mCurrentResults.length === 0)
	{
		this.mResultsScrollContainer.append(
			$('<div class="rup-empty-state text-font-small font-color-description">No matching perks or perk groups found.</div>')
		);
		this.mResultsListContainer.trigger('update', true);
		return;
	}

	for (var i = 0; i < this.mCurrentResults.length; ++i)
	{
		(function (_item)
		{
			var isSelected = self.isItemSelected(_item.type, _item.id);
			var row = $('<div class="rup-item-row rup-result-row"/>');
			if (isSelected)
			{
				row.addClass('is-added');
			}
			if (_item.type === 'group')
			{
				row.addClass('is-group');
			}

			var iconWrap = $('<div class="rup-item-icon-wrap"/>');
			if (_item.icon !== '')
			{
				var img = $('<img class="rup-item-icon"/>');
				img.attr('src', Path.GFX + _item.icon);
				iconWrap.append(img);
			}
			row.append(iconWrap);

			var textWrap = $('<div class="rup-item-text"/>');
			var nameDiv = $('<div class="rup-item-name text-font-normal"/>').text(_item.name);
			var metaDiv = $('<div class="rup-item-meta text-font-very-small"/>').text(_item.meta);
			textWrap.append(nameDiv);
			textWrap.append(metaDiv);
			row.append(textWrap);

			var actionDiv = $('<div class="rup-item-action text-font-small"/>');
			actionDiv.text(isSelected ? 'Added' : '+');
			row.append(actionDiv);

			self.bindItemTooltip(row, _item);

			if (!isSelected)
			{
				row.on('click', function ()
				{
					row.unbindTooltip();
					self.addSelectedItem(_item.type, _item.id);
				});
			}

			self.mResultsScrollContainer.append(row);
		})(this.mCurrentResults[i]);
	}

	this.mResultsListContainer.trigger('update', true);
};

ReforgedUniversalPerksScreen.prototype.renderSelectedList = function ()
{
	var self = this;

	this.unbindDynamicTooltips(this.mSelectedScrollContainer);
	this.mSelectedScrollContainer.empty();

	var effectiveItems = this.getEffectiveSelectedItems();
	var count = effectiveItems.length;
	this.mSelectedTitleLabel.text('Selected (' + count + ')');

	if (count > 0)
	{
		this.mClearAllButton.removeClass('display-none');
	}
	else
	{
		this.mClearAllButton.addClass('display-none');
	}

	if (this.mResetOriginButton !== null)
	{
		if (this.hasSuppressedOriginItems(this.mCurrentOriginID))
		{
			this.mResetOriginButton.removeClass('display-none');
		}
		else
		{
			this.mResetOriginButton.addClass('display-none');
		}
	}

	if (count === 0)
	{
		this.mSelectedScrollContainer.append(
			$('<div class="rup-empty-state text-font-small font-color-description">No universal perks selected.<br/>Click any perk or group above to add it.</div>')
		);
		this.mSelectedListContainer.trigger('update', true);
		return;
	}

	for (var i = 0; i < effectiveItems.length; ++i)
	{
		var ref = effectiveItems[i];
		var item = this.mItemLookup[ref.type + ':' + ref.id];
		if (item === undefined)
		{
			continue;
		}

		(function (_item, _fromOrigin)
		{
			var row = $('<div class="rup-item-row rup-selected-row"/>');
			if (_item.type === 'group')
			{
				row.addClass('is-group');
			}
			if (_fromOrigin)
			{
				row.addClass('is-origin');
			}

			var infoArea = $('<div class="rup-selected-info"/>');

			var iconWrap = $('<div class="rup-item-icon-wrap"/>');
			if (_item.icon !== '')
			{
				var img = $('<img class="rup-item-icon"/>');
				img.attr('src', Path.GFX + _item.icon);
				iconWrap.append(img);
			}
			infoArea.append(iconWrap);

			var textWrap = $('<div class="rup-item-text"/>');
			var nameDiv = $('<div class="rup-item-name text-font-normal"/>').text(_item.name);
			var metaDiv = $('<div class="rup-item-meta text-font-very-small"/>').text(_item.meta);
			textWrap.append(nameDiv);
			textWrap.append(metaDiv);
			infoArea.append(textWrap);

			if (_fromOrigin)
			{
				var originBadge = $('<div class="rup-origin-badge text-font-very-small">Origin</div>');
				infoArea.append(originBadge);
			}

			self.bindItemTooltip(infoArea, _item);
			row.append(infoArea);

			var removeBtn = $('<div class="rup-remove-btn text-font-small" title="Remove">X</div>');
			removeBtn.on('click', function (_event)
			{
				_event.stopPropagation();
				infoArea.unbindTooltip();
				self.removeSelectedItem(_item.type, _item.id);
			});
			row.append(removeBtn);

			self.mSelectedScrollContainer.append(row);
		})(item, ref.fromOrigin);
	}

	this.mSelectedListContainer.trigger('update', true);
};

ReforgedUniversalPerksScreen.prototype.collectSelection = function ()
{
	var perks = [];
	var perkGroups = [];

	for (var i = 0; i < this.mSelectedItems.length; ++i)
	{
		if (this.mSelectedItems[i].type === 'group')
		{
			perkGroups.push(this.mSelectedItems[i].id);
		}
		else
		{
			perks.push(this.mSelectedItems[i].id);
		}
	}

	var originSuppressed = {};
	for (var originID in this.mOriginSuppressed)
	{
		if (!this.mOriginSuppressed.hasOwnProperty(originID))
		{
			continue;
		}
		var sup = this.mOriginSuppressed[originID];
		if (sup.perks.length > 0 || sup.perkGroups.length > 0)
		{
			originSuppressed[originID] = {
				perks: sup.perks.slice(0),
				perkGroups: sup.perkGroups.slice(0)
			};
		}
	}

	return {
		perks: perks,
		perkGroups: perkGroups,
		originSuppressed: originSuppressed,
		currentOriginID: this.mCurrentOriginID
	};
};

ReforgedUniversalPerksScreen.prototype.show = function (_data)
{
	var self = this;
	this.loadFromData(_data);
	this.mNewCampaignMenuActive = true;
	this.installMainMenuHooks();
	this.ensureNewCampaignWatchers();
	this.syncCurrentOriginFromModule();
	this.notifyBackendOriginChanged();
	this.syncPanelVisibility();

	// Catch delayed origin auto-selection (e.g. Hardened's HD_applyDefaultValues)
	setTimeout(function ()
	{
		if (self.mNewCampaignMenuActive)
		{
			self.syncCurrentOriginFromModule();
		}
	}, 60);
};

ReforgedUniversalPerksScreen.prototype.hide = function ()
{
	this.mNewCampaignMenuActive = false;
	this.setPanelVisible(false);
};

ReforgedUniversalPerksScreen.prototype.notifyBackendSelectionChanged = function ()
{
	if (this.mSQHandle !== null)
	{
		SQ.call(this.mSQHandle, 'onSelectionChanged', this.collectSelection());
	}
};

ReforgedUniversalPerksScreen.prototype.notifyBackendOriginChanged = function ()
{
	if (this.mSQHandle !== null)
	{
		SQ.call(this.mSQHandle, 'onOriginChanged', this.mCurrentOriginID);
	}
};

registerScreen("ReforgedUniversalPerksScreen", new ReforgedUniversalPerksScreen());
