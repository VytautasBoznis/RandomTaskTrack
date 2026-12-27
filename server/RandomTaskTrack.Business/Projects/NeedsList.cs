using RandomTaskTrack.Data.Models.Projects;

namespace RandomTaskTrack.Business.Projects;

/// <summary>Where the owner's corrections and the AI's answers meet.</summary>
internal static class NeedsList
{
    /// <summary>
    /// The answer, with every correction kept: a match the owner picked stays, one
    /// they rejected does not come back, and a need they said anything about stays
    /// on the list even when the AI left it out this time.
    /// </summary>
    public static List<Need> Merge(Guid projectId, List<Need> current, List<Need> answer, HashSet<Guid> gearIds)
    {
        List<Need> left = current.ToList();
        var merged = new List<Need>();

        foreach (Need need in answer)
        {
            // By name as well, for when it forgot to say which one it was.
            Need? before = left.Find(other => other.Id == need.Id)
                           ?? left.Find(other => need.Id == Guid.Empty &&
                                                 string.Equals(other.Name, need.Name, StringComparison.OrdinalIgnoreCase));

            if (before is not null)
            {
                left.Remove(before);
            }

            need.Id = before?.Id ?? Guid.NewGuid();
            need.RejectedIds = before?.RejectedIds ?? [];
            need.NotNeeded = before?.NotNeeded ?? false;

            bool usable = need.GearId is { } gearId && gearIds.Contains(gearId) && !need.RejectedIds.Contains(gearId);

            if (before?.IsPicked() == true)
            {
                // The note is about the AI's match, so it goes unless they agree.
                need.Note = need.GearId == before.GearId ? need.Note : "";
                need.GearId = before.GearId;
                need.Picked = true;
            }
            else if (need.GearId is not null && !usable)
            {
                need.GearId = null;
                need.Note = "";
            }

            merged.Add(need);
        }

        merged.AddRange(left.Where(need => need.IsCorrected()));

        for (int i = 0; i < merged.Count; i++)
        {
            merged[i].ProjectId = projectId;
            merged[i].Position = i;
        }

        return merged;
    }

    /// <summary>Records what the owner says covers a need, or that nothing does.</summary>
    public static void Match(Need need, Guid? gearId)
    {
        if (gearId == need.GearId)
        {
            return;
        }

        if (need.GearId is { } wrong)
        {
            need.RejectedIds = [.. need.RejectedIds.Append(wrong).Distinct()];
        }

        need.RejectedIds = need.RejectedIds.Where(id => id != gearId).ToArray();
        need.GearId = gearId;
        need.Picked = gearId is not null;
        need.Note = "";
    }
}
