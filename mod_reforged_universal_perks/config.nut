::ReforgedUniversalPerks.Flags <- {
	Perks = "RUP_UniversalPerks",
	PerkGroups = "RUP_UniversalPerkGroups"
};

::ReforgedUniversalPerks.PersistentFileName <- "LastSelection";

::ReforgedUniversalPerks.joinIDs <- function( _ids )
{
	if (_ids == null || _ids.len() == 0)
		return "";

	local result = "";
	foreach (i, id in _ids)
	{
		if (i > 0) result += "|";
		result += id;
	}
	return result;
};

::ReforgedUniversalPerks.splitIDs <- function( _str )
{
	if (_str == null || typeof _str != "string" || _str == "")
		return [];

	local parts = split(_str, "|");
	local ret = [];
	foreach (part in parts)
	{
		if (part != "")
			ret.push(part);
	}
	return ret;
};

::ReforgedUniversalPerks.normalizeSelection <- function( _selection )
{
	local normalized = {
		Perks = [],
		PerkGroups = []
	};

	if (_selection == null || typeof _selection != "table")
		return normalized;

	local rawPerks = null;
	if ("Perks" in _selection) rawPerks = _selection.Perks;
	else if ("perks" in _selection) rawPerks = _selection.perks;

	if (rawPerks != null && typeof rawPerks == "array")
	{
		local seenPerks = {};
		foreach (id in rawPerks)
		{
			if (typeof id == "string" && id != "" && !(id in seenPerks))
			{
				seenPerks[id] <- true;
				normalized.Perks.push(id);
			}
		}
	}

	local rawGroups = null;
	if ("PerkGroups" in _selection) rawGroups = _selection.PerkGroups;
	else if ("perkGroups" in _selection) rawGroups = _selection.perkGroups;

	if (rawGroups != null && typeof rawGroups == "array")
	{
		local seenGroups = {};
		foreach (id in rawGroups)
		{
			if (typeof id == "string" && id != "" && !(id in seenGroups))
			{
				seenGroups[id] <- true;
				normalized.PerkGroups.push(id);
			}
		}
	}

	return normalized;
};

::ReforgedUniversalPerks.loadPersistentSelection <- function()
{
	try
	{
		if (this.Mod.PersistentData.hasFile(this.PersistentFileName))
		{
			local saved = this.Mod.PersistentData.readFile(this.PersistentFileName);
			this.LastSelection = this.normalizeSelection(saved);
		}
	}
	catch (_e)
	{
		::logWarning("ReforgedUniversalPerks: Failed to read persistent selection: " + _e);
		this.LastSelection = {
			Perks = [],
			PerkGroups = []
		};
	}
};

::ReforgedUniversalPerks.savePersistentSelection <- function( _selection )
{
	local normalized = this.normalizeSelection(_selection);
	this.LastSelection = normalized;

	try
	{
		this.Mod.PersistentData.createFile(this.PersistentFileName, normalized);
	}
	catch (_e)
	{
		::logWarning("ReforgedUniversalPerks: Failed to save persistent selection: " + _e);
	}
};

::ReforgedUniversalPerks.collectCatalog <- function()
{
	local perkGroups = [];
	local seenGroupIDs = {};
	local perkMap = {};
	local tierCache = {};

	local function processPerkGroup( _pg, _categoryName )
	{
		if (_pg == null)
			return;

		local pgID = _pg.getID();
		if (pgID in seenGroupIDs)
			return;

		local pgName = _pg.getName();
		if (pgName == null || pgName == "")
			return;

		local tree = _pg.getTree();
		local perkCount = 0;
		local fallbackIcon = "";

		foreach (tierIdx, row in tree)
		{
			local tier = tierIdx + 1;
			foreach (perkID in row)
			{
				local perkDef = ::Const.Perks.findById(perkID);
				if (perkDef == null)
					continue;

				perkCount++;
				if (fallbackIcon == "" && "Icon" in perkDef)
					fallbackIcon = perkDef.Icon;

				if (!(perkID in perkMap))
				{
					perkMap[perkID] <- {
						id = perkDef.ID,
						name = perkDef.Name,
						icon = perkDef.Icon,
						tier = tier,
						groups = [pgName]
					};
					tierCache[perkID] <- tier;
				}
				else
				{
					if (tier < perkMap[perkID].tier)
					{
						perkMap[perkID].tier = tier;
						tierCache[perkID] = tier;
					}
					if (perkMap[perkID].groups.find(pgName) == null)
					{
						perkMap[perkID].groups.push(pgName);
					}
				}
			}
		}

		if (perkCount == 0)
			return;

		seenGroupIDs[pgID] <- true;

		local icon = _pg.getIcon();
		if (icon == null || icon == "")
			icon = fallbackIcon;

		perkGroups.push({
			id = pgID,
			name = pgName,
			icon = icon,
			category = _categoryName,
			perkCount = perkCount
		});
	}

	foreach (category in ::DynamicPerks.PerkGroupCategories.getOrdered())
	{
		local catName = category.getName();
		foreach (pgID in category.getGroups())
		{
			processPerkGroup(::DynamicPerks.PerkGroups.findById(pgID), catName);
		}
	}

	foreach (pg in ::DynamicPerks.PerkGroups.getByType(::DynamicPerks.Class.SpecialPerkGroup))
	{
		processPerkGroup(pg, "Special");
	}

	foreach (pg in ::DynamicPerks.PerkGroups.getAll())
	{
		processPerkGroup(pg, "Other");
	}

	// Include loose perks from Const.Perks.LookupMap that do not belong to any named perk group
	foreach (perkID, perkDef in ::Const.Perks.LookupMap)
	{
		if (perkID in perkMap)
			continue;

		if (perkDef == null || !("ID" in perkDef) || !("Name" in perkDef) || perkDef.Name == null || perkDef.Name == "")
			continue;

		local tier = 1;
		if ("Row" in perkDef && typeof perkDef.Row == "integer")
		{
			tier = ::Math.max(1, ::Math.min(7, perkDef.Row + 1));
		}

		local icon = ("Icon" in perkDef && perkDef.Icon != null) ? perkDef.Icon : "";

		perkMap[perkID] <- {
			id = perkDef.ID,
			name = perkDef.Name,
			icon = icon,
			tier = tier,
			groups = [],
			isLoose = true
		};
		tierCache[perkID] <- tier;
	}

	local perks = [];
	foreach (perkID, entry in perkMap)
	{
		perks.push(entry);
	}

	local sortByName = function( _a, _b )
	{
		local a = _a.name.tolower();
		local b = _b.name.tolower();
		if (a < b) return -1;
		if (a > b) return 1;
		return _a.id <=> _b.id;
	};

	perkGroups.sort(sortByName);
	perks.sort(sortByName);

	this.PerkTierCache = tierCache;

	return {
		perks = perks,
		perkGroups = perkGroups
	};
};

::ReforgedUniversalPerks.getPerkDefaultTier <- function( _perkID )
{
	if (this.PerkTierCache == null)
	{
		this.collectCatalog();
	}

	if (this.PerkTierCache != null && _perkID in this.PerkTierCache)
	{
		return this.PerkTierCache[_perkID];
	}

	local perkDef = ::Const.Perks.findById(_perkID);
	if (perkDef != null && "Row" in perkDef && typeof perkDef.Row == "integer")
	{
		return ::Math.max(1, perkDef.Row + 1);
	}

	return 1;
};

::ReforgedUniversalPerks.getUIData <- function()
{
	local catalog = this.collectCatalog();

	local validPerks = [];
	foreach (perkID in this.LastSelection.Perks)
	{
		if (::Const.Perks.findById(perkID) != null)
		{
			validPerks.push(perkID);
		}
	}

	local validGroups = [];
	foreach (pgID in this.LastSelection.PerkGroups)
	{
		local pg = ::DynamicPerks.PerkGroups.findById(pgID);
		if (pg != null && pg.getName() != "")
		{
			validGroups.push(pgID);
		}
	}

	return {
		perks = catalog.perks,
		perkGroups = catalog.perkGroups,
		selected = {
			perks = validPerks,
			perkGroups = validGroups
		}
	};
};

::ReforgedUniversalPerks.saveSelectionToWorldFlags <- function( _selection )
{
	if (!("Flags" in ::World) || ::MSU.isNull(::World.Flags))
		return;

	local normalized = this.normalizeSelection(_selection);
	::World.Flags.set(this.Flags.Perks, this.joinIDs(normalized.Perks));
	::World.Flags.set(this.Flags.PerkGroups, this.joinIDs(normalized.PerkGroups));
};

::ReforgedUniversalPerks.getCampaignSelection <- function()
{
	if (!("Flags" in ::World) || ::MSU.isNull(::World.Flags))
		return null;

	local hasPerks = ::World.Flags.has(this.Flags.Perks);
	local hasGroups = ::World.Flags.has(this.Flags.PerkGroups);
	if (!hasPerks && !hasGroups)
		return null;

	return {
		Perks = hasPerks ? this.splitIDs(::World.Flags.get(this.Flags.Perks)) : [],
		PerkGroups = hasGroups ? this.splitIDs(::World.Flags.get(this.Flags.PerkGroups)) : []
	};
};

::ReforgedUniversalPerks.applyToPerkTree <- function( _perkTree )
{
	if (_perkTree == null)
		return;

	local selection = this.getCampaignSelection();
	if (selection == null)
		return;

	foreach (pgID in selection.PerkGroups)
	{
		local pg = ::DynamicPerks.PerkGroups.findById(pgID);
		if (pg == null)
			continue;

		if (!_perkTree.hasPerkGroup(pgID))
		{
			_perkTree.addPerkGroup(pgID);
		}
	}

	foreach (perkID in selection.Perks)
	{
		if (::Const.Perks.findById(perkID) == null)
			continue;

		if (!_perkTree.hasPerk(perkID))
		{
			local tier = this.getPerkDefaultTier(perkID);
			_perkTree.addPerk(perkID, tier);
		}
	}
};
