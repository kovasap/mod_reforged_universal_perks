::ReforgedUniversalPerks.Flags <- {
	Perks = "RUP_UniversalPerks",
	PerkGroups = "RUP_UniversalPerkGroups",
	SuppressedOriginPerks = "RUP_SuppressedOriginPerks",
	SuppressedOriginPerkGroups = "RUP_SuppressedOriginPerkGroups"
};

::ReforgedUniversalPerks.PersistentFileName <- "LastSelection";

::ReforgedUniversalPerks.wrapReforgedFirstWorldInit <- function()
{
	if (this.ReforgedFirstWorldInitWrapped)
		return;

	if (!("Reforged" in getroottable()) || !("QueueBucket" in ::Reforged) || !("FirstWorldInit" in ::Reforged.QueueBucket))
		return;

	this.ReforgedFirstWorldInitWrapped = true;

	// Reforged registers AutoConcepts in its first FirstWorldInit callback and immediately
	// parses perk descriptions (including [$ $|Concept.*] tags) in subsequent callbacks and in Hardened.
	// With nested-tooltips >= 0.5.6, ::MSU.getDummyPlayer() returns null on the Main Menu before
	// ::World.State exists, so Reforged's AutoConcepts must be patched right after they are registered.
	local funcs = ::Reforged.QueueBucket.FirstWorldInit;
	for (local i = 0; i < funcs.len(); ++i)
	{
		local origFunc = funcs[i];
		funcs[i] = function()
		{
			origFunc();
			if (!::ReforgedUniversalPerks.ReforgedAutoConceptsPatched
				&& "NestedTooltips" in ::Reforged
				&& "Tooltips" in ::Reforged.NestedTooltips
				&& "Concept" in ::Reforged.NestedTooltips.Tooltips
				&& ::Reforged.NestedTooltips.Tooltips.Concept.len() > 0)
			{
				::ReforgedUniversalPerks.patchReforgedAutoConcepts();
			}
		};
	}
};

::ReforgedUniversalPerks.patchReforgedAutoConcepts <- function()
{
	if (this.ReforgedAutoConceptsPatched)
		return;

	if (!("Reforged" in getroottable()) || !("NestedTooltips" in ::Reforged) || !("AutoConcepts" in ::Reforged.NestedTooltips))
		return;

	if (!("Tooltips" in ::Reforged.NestedTooltips) || !("Concept" in ::Reforged.NestedTooltips.Tooltips))
		return;

	this.ReforgedAutoConceptsPatched = true;

	local seenKeys = {};
	foreach (concept in ::Reforged.NestedTooltips.AutoConcepts)
	{
		local key = split(concept, ".").top();
		if (key in seenKeys || !(key in ::Reforged.NestedTooltips.Tooltips.Concept))
			continue;

		seenKeys[key] <- true;

		local tooltipObj = ::Reforged.NestedTooltips.Tooltips.Concept[key];
		if (!(tooltipObj instanceof ::MSU.Class.CustomTooltip))
			continue;

		local origFn = tooltipObj.Function;
		local conceptID = concept;
		local inFallback = false;
		tooltipObj.setFunction(function( _data )
		{
			if (::MSU.getDummyPlayer() != null)
			{
				return origFn(_data);
			}

			if (_data != null && typeof _data == "table" && "ExtraData" in _data && _data.ExtraData != null)
			{
				return origFn(_data);
			}

			if (inFallback)
			{
				return null;
			}

			inFallback = true;
			local ret = null;
			try
			{
				if ("TooltipScreen" in getroottable() && ::TooltipScreen != null && ::TooltipScreen.m.TooltipEvents != null)
				{
					ret = ::TooltipScreen.m.TooltipEvents.general_queryUIElementTooltipData(null, conceptID, null);
				}
			}
			catch (_e)
			{
				inFallback = false;
				throw _e;
			}
			inFallback = false;
			return ret;
		});
	}
};

::ReforgedUniversalPerks.patchMainMenuPerkTooltip <- function()
{
	if (this.PerkTooltipPatched)
		return;

	if (::MSU.System.Tooltips.hasKey(::MSU.ID, "Perk"))
	{
		local perkTooltip = ::MSU.System.Tooltips.getTooltip(::MSU.ID, "Perk").Tooltip;
		if (perkTooltip instanceof ::MSU.Class.CustomTooltip)
		{
			this.PerkTooltipPatched = true;
			local origPerkFn = perkTooltip.Function;
			perkTooltip.setFunction(function( _data )
			{
				if (::MSU.getDummyPlayer() != null)
				{
					return origPerkFn(_data);
				}

				local filename = ::MSU.System.Tooltips.parseExtraDataForNestedTooltip(_data.ExtraData).filename;
				if (filename in ::MSU.NestedTooltips.PerkIDByFilename)
				{
					local ret = ::TooltipEvents.general_queryUIPerkTooltipData(null, ::MSU.NestedTooltips.PerkIDByFilename[filename]);
					if (ret != null)
						ret.insert(0, { contentType = "ui-perk" });
					return ret;
				}
				return null;
			});
		}
	}
};

::ReforgedUniversalPerks.ensureNestedTooltipsInitialized <- function()
{
	if (this.NestedTooltipsInitialized)
		return;

	this.NestedTooltipsInitialized = true;

	// Ensure Reforged's AutoConcepts get patched as soon as they are created (before
	// Reforged's strings.nut and Hardened's FirstWorldInit parse [$ $|Concept.*] tags).
	this.wrapReforgedFirstWorldInit();
	this.patchMainMenuPerkTooltip();

	// All mod hooks and AfterHooks have already completed by the time the Main Menu is open.
	// Reforged (and Hardened) defer registering Concept nested tooltips and parsing perkDef.Tooltip
	// strings until Hooks.QueueBucket.FirstWorldInit. Execute their FirstWorldInit callbacks early
	// so perk tooltips and nested links work on the New Campaign screen before the first world loads.
	if ("__canCreateDummyPlayer" in ::MSU)
	{
		::MSU.__canCreateDummyPlayer = true;
	}

	if ("FirstWorldInitBucket" in ::Hooks && ::Hooks.FirstWorldInitBucket != null)
	{
		local targetModIDs = [
			"mod_reforged",
			"mod_hardened"
		];

		local toExecute = [];
		local remaining = [];

		foreach (queuedFunction in ::Hooks.FirstWorldInitBucket)
		{
			local modID = queuedFunction.getMod().getID();
			if (targetModIDs.find(modID) != null)
			{
				toExecute.push(queuedFunction);
			}
			else
			{
				remaining.push(queuedFunction);
			}
		}

		if (toExecute.len() > 0)
		{
			::Hooks.FirstWorldInitBucket = remaining;
			::Hooks.__executeQueuedFunctions(toExecute);
		}
	}

	this.patchMainMenuNestedTooltips();
};

::ReforgedUniversalPerks.patchMainMenuNestedTooltips <- function()
{
	// In the main menu, ::MSU.getDummyPlayer() returns null because ::World.State does not exist yet.
	// Guard Perk and Reforged AutoConcept nested tooltips so they gracefully pass null entityId on the main menu.
	this.patchMainMenuPerkTooltip();
	this.patchReforgedAutoConcepts();
};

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

::ReforgedUniversalPerks.normalizeIDArray <- function( _raw )
{
	local ret = [];
	if (_raw == null || typeof _raw != "array")
		return ret;

	local seen = {};
	foreach (id in _raw)
	{
		if (typeof id == "string" && id != "" && !(id in seen))
		{
			seen[id] <- true;
			ret.push(id);
		}
	}
	return ret;
};

::ReforgedUniversalPerks.normalizeSelection <- function( _selection )
{
	local normalized = {
		Perks = [],
		PerkGroups = [],
		OriginSuppressed = {}
	};

	if (_selection == null || typeof _selection != "table")
		return normalized;

	local rawPerks = null;
	if ("Perks" in _selection) rawPerks = _selection.Perks;
	else if ("perks" in _selection) rawPerks = _selection.perks;
	normalized.Perks = this.normalizeIDArray(rawPerks);

	local rawGroups = null;
	if ("PerkGroups" in _selection) rawGroups = _selection.PerkGroups;
	else if ("perkGroups" in _selection) rawGroups = _selection.perkGroups;
	normalized.PerkGroups = this.normalizeIDArray(rawGroups);

	local rawOriginSuppressed = null;
	if ("OriginSuppressed" in _selection) rawOriginSuppressed = _selection.OriginSuppressed;
	else if ("originSuppressed" in _selection) rawOriginSuppressed = _selection.originSuppressed;

	if (rawOriginSuppressed != null && typeof rawOriginSuppressed == "table")
	{
		foreach (originID, entry in rawOriginSuppressed)
		{
			if (typeof originID != "string" || originID == "" || entry == null || typeof entry != "table")
				continue;

			local supPerks = this.normalizeIDArray("Perks" in entry ? entry.Perks : ("perks" in entry ? entry.perks : null));
			local supGroups = this.normalizeIDArray("PerkGroups" in entry ? entry.PerkGroups : ("perkGroups" in entry ? entry.perkGroups : null));
			if (supPerks.len() > 0 || supGroups.len() > 0)
			{
				normalized.OriginSuppressed[originID] <- {
					Perks = supPerks,
					PerkGroups = supGroups
				};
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
			PerkGroups = [],
			OriginSuppressed = {}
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

::ReforgedUniversalPerks.collectOriginPerks <- function()
{
	if (this.OriginPerksCache != null)
		return this.OriginPerksCache;

	local originMap = {};
	local scriptFiles = ::IO.enumerateFiles("scripts/scenarios/world");
	if (scriptFiles == null)
	{
		this.OriginPerksCache = originMap;
		return originMap;
	}

	foreach (scriptFile in scriptFiles)
	{
		if (scriptFile == "scripts/scenarios/world/starting_scenario")
			continue;

		local scenario = null;
		try
		{
			scenario = ::new(scriptFile);
		}
		catch (_e)
		{
			continue;
		}

		if (scenario == null || !scenario.isValid() || !("onBuildPerkTree" in scenario))
			continue;

		local probeTree = ::new(::DynamicPerks.Class.PerkTree);
		this.IsProbingOrigin = true;
		try
		{
			scenario.onBuildPerkTree(probeTree);
		}
		catch (_e)
		{
			// Conditional origins that inspect actor/world state during onBuildPerkTree do not grant unconditional perks.
		}
		this.IsProbingOrigin = false;

		local originGroups = [];
		local coveredPerks = {};

		if ("m" in probeTree && "PerkGroupIDs" in probeTree.m)
		{
			foreach (pgID in probeTree.m.PerkGroupIDs)
			{
				local pg = ::DynamicPerks.PerkGroups.findById(pgID);
				if (pg == null || pg.getName() == null || pg.getName() == "")
					continue;

				if (originGroups.find(pgID) == null)
					originGroups.push(pgID);

				foreach (row in pg.getTree())
				{
					foreach (perkID in row)
					{
						coveredPerks[perkID] <- true;
					}
				}
			}
		}

		local originPerks = [];
		if ("m" in probeTree && "PerkLookupMap" in probeTree.m)
		{
			foreach (perkID, perk in probeTree.m.PerkLookupMap)
			{
				if (perkID in coveredPerks)
					continue;

				if (::Const.Perks.findById(perkID) != null && originPerks.find(perkID) == null)
				{
					originPerks.push(perkID);
				}
			}
		}

		if (originGroups.len() > 0 || originPerks.len() > 0)
		{
			originMap[scenario.getID()] <- {
				perks = originPerks,
				perkGroups = originGroups
			};
		}
	}

	this.OriginPerksCache = originMap;
	return originMap;
};

::ReforgedUniversalPerks.getUIData <- function()
{
	local catalog = this.collectCatalog();
	local originPerks = this.collectOriginPerks();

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

	local validOriginSuppressed = {};
	if ("OriginSuppressed" in this.LastSelection && typeof this.LastSelection.OriginSuppressed == "table")
	{
		foreach (originID, entry in this.LastSelection.OriginSuppressed)
		{
			if (!(originID in originPerks))
				continue;

			local supPerks = [];
			foreach (perkID in entry.Perks)
			{
				if (originPerks[originID].perks.find(perkID) != null)
					supPerks.push(perkID);
			}

			local supGroups = [];
			foreach (pgID in entry.PerkGroups)
			{
				if (originPerks[originID].perkGroups.find(pgID) != null)
					supGroups.push(pgID);
			}

			if (supPerks.len() > 0 || supGroups.len() > 0)
			{
				validOriginSuppressed[originID] <- {
					perks = supPerks,
					perkGroups = supGroups
				};
			}
		}
	}

	return {
		perks = catalog.perks,
		perkGroups = catalog.perkGroups,
		originPerks = originPerks,
		selected = {
			perks = validPerks,
			perkGroups = validGroups,
			originSuppressed = validOriginSuppressed
		}
	};
};

::ReforgedUniversalPerks.saveSelectionToWorldFlags <- function( _selection, _scenarioID = null )
{
	if (!("Flags" in ::World) || ::MSU.isNull(::World.Flags))
		return;

	local normalized = this.normalizeSelection(_selection);
	::World.Flags.set(this.Flags.Perks, this.joinIDs(normalized.Perks));
	::World.Flags.set(this.Flags.PerkGroups, this.joinIDs(normalized.PerkGroups));

	local supPerks = [];
	local supGroups = [];
	if (_scenarioID != null && this.LastSelectedOriginID != "scenario.random" && _scenarioID in normalized.OriginSuppressed)
	{
		supPerks = normalized.OriginSuppressed[_scenarioID].Perks;
		supGroups = normalized.OriginSuppressed[_scenarioID].PerkGroups;
	}
	::World.Flags.set(this.Flags.SuppressedOriginPerks, this.joinIDs(supPerks));
	::World.Flags.set(this.Flags.SuppressedOriginPerkGroups, this.joinIDs(supGroups));
};

::ReforgedUniversalPerks.getSuppressedOriginSelection <- function()
{
	if (!("Flags" in ::World) || ::MSU.isNull(::World.Flags))
		return null;

	local hasPerks = ::World.Flags.has(this.Flags.SuppressedOriginPerks);
	local hasGroups = ::World.Flags.has(this.Flags.SuppressedOriginPerkGroups);
	if (!hasPerks && !hasGroups)
		return null;

	local perks = hasPerks ? this.splitIDs(::World.Flags.get(this.Flags.SuppressedOriginPerks)) : [];
	local groups = hasGroups ? this.splitIDs(::World.Flags.get(this.Flags.SuppressedOriginPerkGroups)) : [];
	if (perks.len() == 0 && groups.len() == 0)
		return null;

	return {
		Perks = perks,
		PerkGroups = groups
	};
};

::ReforgedUniversalPerks.beginOriginBuildSuppression <- function()
{
	local suppressed = this.getSuppressedOriginSelection();
	if (suppressed == null)
	{
		this.ActiveOriginSuppression = null;
		return;
	}

	local perksMap = {};
	local groupsMap = {};

	foreach (perkID in suppressed.Perks)
	{
		perksMap[perkID] <- true;
	}

	foreach (pgID in suppressed.PerkGroups)
	{
		groupsMap[pgID] <- true;
		local pg = ::DynamicPerks.PerkGroups.findById(pgID);
		if (pg != null)
		{
			foreach (row in pg.getTree())
			{
				foreach (perkID in row)
				{
					perksMap[perkID] <- true;
				}
			}
		}
	}

	this.ActiveOriginSuppression = {
		Perks = perksMap,
		PerkGroups = groupsMap
	};
};

::ReforgedUniversalPerks.endOriginBuildSuppression <- function()
{
	this.ActiveOriginSuppression = null;
};

::ReforgedUniversalPerks.isOriginPerkSuppressed <- function( _perkID )
{
	return this.ActiveOriginSuppression != null && _perkID in this.ActiveOriginSuppression.Perks;
};

::ReforgedUniversalPerks.isOriginPerkGroupSuppressed <- function( _pgID )
{
	return this.ActiveOriginSuppression != null && _pgID in this.ActiveOriginSuppression.PerkGroups;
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
