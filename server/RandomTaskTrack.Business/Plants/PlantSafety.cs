using RandomTaskTrack.Data.Models.Plants;

namespace RandomTaskTrack.Business.Plants;

/// <summary>
/// Where the AI and the database disagree about poison, the more cautious answer
/// counts, and it says that they disagree. In code, because this is not something to
/// leave to a prompt.
/// </summary>
internal static class PlantSafety
{
    public static void Compare(PlantWarnings? warnings, PlantFacts? facts)
    {
        if (warnings is null || facts is null)
        {
            return;
        }

        Compare(warnings.Cats, facts.PoisonousToPets);
        Compare(warnings.Dogs, facts.PoisonousToPets);
        Compare(warnings.People, facts.PoisonousToPeople);
    }

    private static void Compare(PlantHarm harm, bool? poisonous)
    {
        bool harmless = harm.Severity == "none";
        bool known = harm.Severity != PlantHarm.UNKNOWN;

        if (poisonous == true && (harmless || !known))
        {
            // Not how badly, so not "mild" either: that says it passes by itself.
            harm.Severity = "serious";
            harm.How = Add(harm.How, harmless
                ? "Perenual lists it as poisonous, so the sources disagree."
                : "Perenual lists it as poisonous, without saying how badly.");
        }

        // The other way round it only gets said. And "not poisonous" does not settle
        // an "unknown": it may just as well mean that nobody filled it in.
        else if (poisonous == false && known && !harmless)
        {
            harm.How = Add(harm.How, "Perenual lists it as not poisonous, so the sources disagree.");
        }
    }

    private static string Add(string how, string note) =>
        how == "" ? note : $"{how}{(how.EndsWith('.') ? "" : ".")} {note}";
}
