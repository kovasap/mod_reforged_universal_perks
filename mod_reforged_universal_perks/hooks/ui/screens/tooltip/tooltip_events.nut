::ReforgedUniversalPerks.HooksMod.hook("scripts/ui/screens/tooltip/tooltip_events", function(q) {
	q.general_querySkillNestedTooltipData = @(__original) function( _data )
	{
		if (::MSU.getDummyPlayer() != null)
		{
			return __original(_data);
		}

		// On the main menu, ::MSU.getDummyPlayer() is null because ::World.State is not initialized yet.
		// Try the skill's own tooltip first (works for most status effects), and fall back to a safe
		// container-free tooltip if it accesses getContainer()/getActor().
		local cachedSkillObj = ::MSU.NestedTooltips.getObjFromFilename(_data.filename, ::MSU.NestedTooltips.SkillObjectsByFilename);
		if (cachedSkillObj == null)
		{
			return null;
		}

		try
		{
			local fullTooltip = cachedSkillObj.getNestedTooltip();
			if (typeof fullTooltip == "array" && fullTooltip.len() > 0)
			{
				return fullTooltip;
			}
		}
		catch (_e)
		{
		}

		local titleText = cachedSkillObj.m.Name;
		try
		{
			titleText = cachedSkillObj.getName();
		}
		catch (_e)
		{
		}

		local descText = cachedSkillObj.m.Description;
		try
		{
			descText = cachedSkillObj.getDescription();
		}
		catch (_e)
		{
		}

		local ret = [
			{
				id = 1,
				type = "title",
				text = titleText
			},
			{
				id = 2,
				type = "description",
				text = descText
			}
		];

		if (cachedSkillObj.isActive())
		{
			local apCost = cachedSkillObj.m.ActionPointCost;
			local fatCost = cachedSkillObj.m.FatigueCost;
			if (apCost > 0 || fatCost > 0)
			{
				ret.push({
					id = 3,
					type = "text",
					text = format("Costs [b]%i[/b] AP and builds [b]%i[/b] Fatigue", apCost, fatCost)
				});
			}
		}

		return ret;
	}
});
