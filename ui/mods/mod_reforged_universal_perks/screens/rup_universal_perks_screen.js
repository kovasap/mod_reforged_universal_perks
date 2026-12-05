"use strict";

var ReforgedUniversalPerksScreen = function ()
{
	MSUUIScreen.call(this);
	this.mID = "ReforgedUniversalPerksScreen";
	this.mIsVisible = false;

	this.mDialogContainer = null;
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
	this.mSelectedListContainer = null;
	this.mSelectedScrollContainer = null;

	this.mPreviousButton = null;
	this.mStartButton = null;

	// Catalog & state
	this.mAllItems = [];       // Unified list of { type: 'group'|'perk', id, name, nameLower, icon, meta, category, tier, groups }
	this.mItemLookup = {};     // Key: type + ':' + id -> item
	this.mSelectedItems = [];  // Ordered array of { type: 'group'|'perk', id }
	this.mFilterMode = 'all';  // 'all' | 'group' | 'perk'
	this.mSearchQuery = '';
	this.mCurrentResults = [];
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

	this.mContainer = $('<div class="rup-universal-perks-screen dialog-screen ui-control display-none opacity-none"/>');
	_parentDiv.append(this.mContainer);

	var dialogLayout = $('<div class="l-dialog-container"/>');
	this.mContainer.append(dialogLayout);
	this.mDialogContainer = dialogLayout.createDialog(
		'Universal Perks',
		'Select perks or perk groups guaranteed for every brother in this campaign',
		null,
		false,
		'dialog-800-720-2'
	);

	var contentContainer = this.mDialogContainer.findDialogContentContainer();
	var body = $('<div class="rup-body"/>');
	contentContainer.append(body);

	// Left column: Search & Add
	var leftColumn = $('<div class="rup-column rup-left-column"/>');
	body.append(leftColumn);

	var searchHeader = $('<div class="rup-section-header"/>');
	leftColumn.append(searchHeader);
	searchHeader.append($('<div class="rup-section-title title-font-big font-color-title">Search Perks &amp; Groups</div>'));

	var searchBoxWrapper = $('<div class="rup-search-box-wrapper"/>');
	leftColumn.append(searchBoxWrapper);

	this.mSearchInput = $('<input type="text" class="rup-search-input text-font-normal font-color-brother-name" placeholder="Search perks or perk groups..."/>');
	searchBoxWrapper.append(this.mSearchInput);

	this.mSearchClearButton = $('<div class="rup-search-clear-btn text-font-normal display-none">X</div>');
	searchBoxWrapper.append(this.mSearchClearButton);

	this.mSearchInput.on('input keyup', function (_event)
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
	leftColumn.append(filterBar);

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
	leftColumn.append(resultsListLayout);
	this.mResultsListContainer = resultsListLayout.createList(2, null, false);
	this.mResultsScrollContainer = this.mResultsListContainer.findListScrollContainer();

	// Right column: Selected list
	var rightColumn = $('<div class="rup-column rup-right-column"/>');
	body.append(rightColumn);

	var selectedHeader = $('<div class="rup-section-header"/>');
	rightColumn.append(selectedHeader);

	this.mSelectedTitleLabel = $('<div class="rup-section-title title-font-big font-color-title">Selected (0)</div>');
	selectedHeader.append(this.mSelectedTitleLabel);

	this.mClearAllButton = $('<div class="rup-clear-all-btn text-font-small display-none">Clear All</div>');
	selectedHeader.append(this.mClearAllButton);

	this.mClearAllButton.on('click', function ()
	{
		self.clearAllSelected();
	});

	var selectedListLayout = $('<div class="rup-list-layout rup-selected-list-layout"/>');
	rightColumn.append(selectedListLayout);
	this.mSelectedListContainer = selectedListLayout.createList(2, null, false);
	this.mSelectedScrollContainer = this.mSelectedListContainer.findListScrollContainer();

	// Footer button bar
	var footerButtonBar = $('<div class="l-button-bar"/>');
	this.mDialogContainer.findDialogFooterContainer().append(footerButtonBar);

	var prevLayout = $('<div class="l-cancel-button"/>');
	footerButtonBar.append(prevLayout);
	this.mPreviousButton = prevLayout.createTextButton("Previous", function ()
	{
		self.notifyBackendPreviousButtonPressed();
	}, '', 1);

	var startLayout = $('<div class="l-ok-button"/>');
	footerButtonBar.append(startLayout);
	this.mStartButton = startLayout.createTextButton("Start", function ()
	{
		self.notifyBackendStartButtonPressed();
	}, '', 1);

	this.mIsVisible = false;
};

ReforgedUniversalPerksScreen.prototype.destroyDIV = function ()
{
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

	if (this.mPreviousButton !== null)
	{
		this.mPreviousButton.remove();
		this.mPreviousButton = null;
	}
	if (this.mStartButton !== null)
	{
		this.mStartButton.remove();
		this.mStartButton = null;
	}
	if (this.mDialogContainer !== null)
	{
		this.mDialogContainer.empty();
		this.mDialogContainer.remove();
		this.mDialogContainer = null;
	}
	if (this.mContainer !== null)
	{
		this.mContainer.empty();
		this.mContainer.remove();
		this.mContainer = null;
	}

	this.mSearchInput = null;
	this.mSearchClearButton = null;
	this.mFilterAllButton = null;
	this.mFilterGroupsButton = null;
	this.mFilterPerksButton = null;
	this.mResultsCountLabel = null;
	this.mSelectedTitleLabel = null;
	this.mClearAllButton = null;
};

ReforgedUniversalPerksScreen.prototype.unbindDynamicTooltips = function (_container)
{
	if (_container === null || _container === undefined)
	{
		return;
	}

	_container.find('[data-rup-tooltip="1"]').each(function ()
	{
		$(this).unbindTooltip();
	});
};

ReforgedUniversalPerksScreen.prototype.bindItemTooltip = function (_element, _item)
{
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
};

ReforgedUniversalPerksScreen.prototype.loadFromData = function (_data)
{
	this.mAllItems = [];
	this.mItemLookup = {};
	this.mSelectedItems = [];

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
			var perkMeta = 'Perk - Tier ' + entry.tier;
			if (groupStr !== '')
			{
				perkMeta += ' (' + groupStr + ')';
			}

			item = {
				type: 'perk',
				id: entry.id,
				name: entry.name,
				nameLower: entry.name.toLowerCase(),
				searchText: (entry.name + ' ' + groupStr + ' tier ' + entry.tier + ' perk').toLowerCase(),
				icon: entry.icon || '',
				meta: perkMeta,
				tier: entry.tier
			};
			key = 'perk:' + item.id;
			this.mAllItems.push(item);
			this.mItemLookup[key] = item;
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
	}

	if (this.mStartButton !== null)
	{
		this.mStartButton.changeButtonText(_data.hasNextStep ? "Next" : "Start");
	}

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

ReforgedUniversalPerksScreen.prototype.isItemSelected = function (_type, _id)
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

	this.mSelectedItems.push({ type: _type, id: _id });
	this.renderSelectedList();
	this.renderResultsList();
	this.notifyBackendSelectionChanged();
	return true;
};

ReforgedUniversalPerksScreen.prototype.removeSelectedItem = function (_type, _id)
{
	for (var i = 0; i < this.mSelectedItems.length; ++i)
	{
		if (this.mSelectedItems[i].type === _type && this.mSelectedItems[i].id === _id)
		{
			this.mSelectedItems.splice(i, 1);
			this.renderSelectedList();
			this.renderResultsList();
			this.notifyBackendSelectionChanged();
			return true;
		}
	}
	return false;
};

ReforgedUniversalPerksScreen.prototype.clearAllSelected = function ()
{
	if (this.mSelectedItems.length === 0)
	{
		return;
	}

	this.mSelectedItems = [];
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
			$('<div class="rup-empty-state text-font-normal font-color-description">No matching perks or perk groups found.</div>')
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
			actionDiv.text(isSelected ? 'Added' : '+ Add');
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

	var count = this.mSelectedItems.length;
	this.mSelectedTitleLabel.text('Selected (' + count + ')');

	if (count > 0)
	{
		this.mClearAllButton.removeClass('display-none');
	}
	else
	{
		this.mClearAllButton.addClass('display-none');
	}

	if (count === 0)
	{
		this.mSelectedScrollContainer.append(
			$('<div class="rup-empty-state text-font-normal font-color-description">No universal perks selected.<br/><br/>Search on the left and click any perk or perk group to guarantee it for all brothers in this campaign.</div>')
		);
		this.mSelectedListContainer.trigger('update', true);
		return;
	}

	for (var i = 0; i < this.mSelectedItems.length; ++i)
	{
		var ref = this.mSelectedItems[i];
		var item = this.mItemLookup[ref.type + ':' + ref.id];
		if (item === undefined)
		{
			continue;
		}

		(function (_item)
		{
			var row = $('<div class="rup-item-row rup-selected-row"/>');
			if (_item.type === 'group')
			{
				row.addClass('is-group');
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

			self.bindItemTooltip(infoArea, _item);
			row.append(infoArea);

			var removeBtn = $('<div class="rup-remove-btn text-font-normal" title="Remove">X</div>');
			removeBtn.on('click', function (_event)
			{
				_event.stopPropagation();
				infoArea.unbindTooltip();
				self.removeSelectedItem(_item.type, _item.id);
			});
			row.append(removeBtn);

			self.mSelectedScrollContainer.append(row);
		})(item);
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

	return {
		perks: perks,
		perkGroups: perkGroups
	};
};

ReforgedUniversalPerksScreen.prototype.show = function (_data)
{
	this.loadFromData(_data);

	var self = this;
	var offset = -(this.mContainer.parent().width() + this.mContainer.width());
	this.mContainer.css({ 'left': offset, 'opacity': 0 });
	this.mContainer.velocity("finish", true).velocity({ opacity: 1, left: '0', right: '0' }, {
		duration: Constants.SCREEN_SLIDE_IN_OUT_DELAY,
		easing: 'swing',
		begin: function ()
		{
			$(this).removeClass('display-none opacity-none').addClass('display-block');
			self.notifyBackendOnAnimating();
		},
		complete: function ()
		{
			self.mIsVisible = true;
			if (self.mResultsListContainer !== null)
			{
				self.mResultsListContainer.trigger('update', true);
			}
			if (self.mSelectedListContainer !== null)
			{
				self.mSelectedListContainer.trigger('update', true);
			}
			if (self.mSearchInput !== null)
			{
				self.mSearchInput.focus();
			}
			self.notifyBackendOnShown();
		}
	});
	this.onShow();
};

ReforgedUniversalPerksScreen.prototype.hide = function ()
{
	var self = this;
	this.mIsVisible = false;

	if (this.mSearchInput !== null)
	{
		this.mSearchInput.blur();
	}

	var offset = -(this.mContainer.parent().width() + this.mContainer.width());
	this.mContainer.velocity("finish", true).velocity({ opacity: 0, left: offset }, {
		duration: Constants.SCREEN_SLIDE_IN_OUT_DELAY,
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
};

ReforgedUniversalPerksScreen.prototype.notifyBackendSelectionChanged = function ()
{
	if (this.mSQHandle !== null)
	{
		SQ.call(this.mSQHandle, 'onSelectionChanged', this.collectSelection());
	}
};

ReforgedUniversalPerksScreen.prototype.notifyBackendPreviousButtonPressed = function ()
{
	if (!this.mIsVisible || this.mSQHandle === null)
	{
		return;
	}

	SQ.call(this.mSQHandle, 'onPreviousButtonPressed', this.collectSelection());
};

ReforgedUniversalPerksScreen.prototype.notifyBackendStartButtonPressed = function ()
{
	if (!this.mIsVisible || this.mSQHandle === null)
	{
		return;
	}

	SQ.call(this.mSQHandle, 'onStartButtonPressed', this.collectSelection());
};

registerScreen("ReforgedUniversalPerksScreen", new ReforgedUniversalPerksScreen());
